package com.athensgame.platform;

import java.time.Instant;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.testcontainers.junit.jupiter.Testcontainers;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers
class PlaySessionArrivalIntegrationTest extends Epic2IntegrationSupport {

    private static final String CITY_TITLE = "The Marble Messenger";
    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void arrivalValidationAndExplanationFlowAgainstPostgres() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var encoder = context.getBean(PasswordEncoder.class);
            try (var update = connection.prepareStatement(
                    "UPDATE athens.accounts SET password_hash = ? WHERE email = ?")) {
                update.setString(1, encoder.encode("user-demo-password"));
                update.setString(2, "user@athens.test");
                update.executeUpdate();
                update.setString(1, encoder.encode("admin-demo-password"));
                update.setString(2, "admin@athens.test");
                update.executeUpdate();
            }
            var gm = login(context, "user@athens.test");
            var player = login(context, "admin@athens.test");

            long gameId = idByTitle(database, "prepared_games", CITY_TITLE);
            var created = gm.post("/api/lobbies", """
                    {"gameId":%d,"version":1}
                    """.formatted(gameId));
            assertThat(created.statusCode()).isEqualTo(201);
            long lobbyId = responseId(created);

            String token = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body())
                    .path("invitationToken").asText();
            assertThat(player.post("/api/lobbies/join", "{\"invitationToken\":\"" + token + "\"}")
                    .statusCode()).isEqualTo(200);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(player.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);

            var started = gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
            assertThat(started.statusCode()).isEqualTo(200);
            String sessionIdText = JSON.readTree(started.body()).path("playSessionId").asText();
            assertThat(sessionIdText).isNotBlank();
            long sessionId = Long.parseLong(sessionIdText);

            // Initial details: only Location 1 is visible, uncompleted, explanation is null
            var initialResp = gm.get("/api/play-sessions/" + sessionId);
            assertThat(initialResp.statusCode()).isEqualTo(200);
            JsonNode initial = JSON.readTree(initialResp.body());
            long loc1Id = initial.path("currentLocationId").asLong();
            assertThat(initial.path("locations")).hasSize(1);
            assertThat(initial.path("locations").get(0).path("completed").asBoolean()).isFalse();
            assertThat(initial.path("locations").get(0).path("explanation").isNull()).isTrue();

            long now = Instant.now().toEpochMilli();

            // Missing accuracyMeters/timestamp -> 400 Bad Request
            var missingFields = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9715,"longitude":23.7257}
                    """.formatted(loc1Id));
            assertThat(missingFields.statusCode()).isEqualTo(400);

            // Stale reading (> 15s) -> 409 LOCATION_READING_STALE
            var stale = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9715,"longitude":23.7257,"accuracyMeters":10.0,"timestamp":%d}
                    """.formatted(loc1Id, now - 20_000));
            assertThat(stale.statusCode()).isEqualTo(409);
            assertThat(JSON.readTree(stale.body()).path("code").asText()).isEqualTo("LOCATION_READING_STALE");

            // Inaccurate reading (> 50m) -> 409 LOCATION_ACCURACY_INSUFFICIENT
            var inaccurate = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9715,"longitude":23.7257,"accuracyMeters":75.0,"timestamp":%d}
                    """.formatted(loc1Id, now));
            assertThat(inaccurate.statusCode()).isEqualTo(409);
            assertThat(JSON.readTree(inaccurate.body()).path("code").asText())
                    .isEqualTo("LOCATION_ACCURACY_INSUFFICIENT");

            // Outside Arrival Zone -> 409 ARRIVAL_NOT_VERIFIED
            var outsideZone = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9800,"longitude":23.7257,"accuracyMeters":10.0,"timestamp":%d}
                    """.formatted(loc1Id, now));
            assertThat(outsideZone.statusCode()).isEqualTo(409);
            assertThat(JSON.readTree(outsideZone.body()).path("code").asText()).isEqualTo("ARRIVAL_NOT_VERIFIED");

            // Non-current / locked location -> 409 LOCATION_UNAVAILABLE
            var wrongLocation = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9722,"longitude":23.7261,"accuracyMeters":10.0,"timestamp":%d}
                    """.formatted(loc1Id + 1, now));
            assertThat(wrongLocation.statusCode()).isEqualTo(409);
            assertThat(JSON.readTree(wrongLocation.body()).path("code").asText()).isEqualTo("LOCATION_UNAVAILABLE");

            // Valid arrival for Location 1 -> 200, explanation revealed, Location 2 unlocked without explanation
            var arrived1 = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9715,"longitude":23.7257,"accuracyMeters":12.5,"timestamp":%d}
                    """.formatted(loc1Id, now));
            assertThat(arrived1.statusCode()).isEqualTo(200);
            JsonNode after1 = JSON.readTree(arrived1.body());
            assertThat(after1.path("status").asText()).isEqualTo("playing");
            long loc2Id = after1.path("currentLocationId").asLong();
            assertThat(loc2Id).isNotEqualTo(loc1Id);
            assertThat(after1.path("locations")).hasSize(2);

            JsonNode loc1View = findLocation(after1, loc1Id);
            assertThat(loc1View.path("completed").asBoolean()).isTrue();
            assertThat(loc1View.path("explanation").asText()).isEqualTo("The owl is the messenger's sign.");

            JsonNode loc2View = findLocation(after1, loc2Id);
            assertThat(loc2View.path("completed").asBoolean()).isFalse();
            assertThat(loc2View.path("explanation").isNull()).isTrue();
            assertThat(after1.path("followUps")).hasSize(1);

            // Switch to Thread 2, attempt arrival after session expiry -> 409 PLAY_SESSION_CLOSED
            assertThat(gm.put("/api/play-sessions/" + sessionId + "/thread", "{\"threadPosition\":2}")
                    .statusCode()).isEqualTo(200);
            JsonNode thread2State = JSON.readTree(gm.get("/api/play-sessions/" + sessionId).body());
            long loc3Id = thread2State.path("currentLocationId").asLong();

            try (var stmt = connection.prepareStatement(
                    "UPDATE athens.play_sessions SET started_at = CURRENT_TIMESTAMP - interval '2 seconds', "
                            + "deadline = CURRENT_TIMESTAMP - interval '1 second' WHERE id = ?")) {
                stmt.setLong(1, sessionId);
                stmt.executeUpdate();
            }

            var expiredArrival = gm.post("/api/play-sessions/" + sessionId + "/arrivals", """
                    {"locationId":%d,"latitude":37.9709,"longitude":23.7249,"accuracyMeters":10.0,"timestamp":%d}
                    """.formatted(loc3Id, Instant.now().toEpochMilli()));
            assertThat(expiredArrival.statusCode()).isEqualTo(409);
            assertThat(JSON.readTree(expiredArrival.body()).path("code").asText()).isEqualTo("PLAY_SESSION_CLOSED");
        }
    }

    private static JsonNode findLocation(JsonNode details, long locationId) {
        for (JsonNode location : details.path("locations")) {
            if (location.path("id").asLong() == locationId) {
                return location;
            }
        }
        throw new IllegalStateException("Location " + locationId + " not found in response");
    }
}
