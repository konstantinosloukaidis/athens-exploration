package com.athensgame.platform;

import java.net.http.HttpResponse;
import java.sql.Connection;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

@Testcontainers
class LobbyLifecycleIntegrationTest extends Epic2IntegrationSupport {

    private static final String CITY_TITLE = "The Marble Messenger";
    private static final String MUSEUM_TITLE = "The Archivist's Cabinet";
    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void creationDerivesMembershipAndAuthority() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.execute("DELETE FROM athens.lobbies WHERE title LIKE 'Sample:%'");
            var user = login(context, "user@athens.test");
            var created = user.post("/api/lobbies", cityRequest(database));
            assertThat(created.statusCode()).isEqualTo(201);
            long lobbyId = responseId(created);
            assertThat(user.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(200);
            var admin = login(context, "admin@athens.test");
            assertThat(admin.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(404);
            assertThat(admin.get("/api/lobbies/" + lobbyId + "/invitation").statusCode()).isEqualTo(404);

            JsonNode lobby = JSON.readTree(created.body());
            assertThat(lobby.path("id").isIntegralNumber()).isTrue();
            assertThat(lobby.path("id").asLong()).isEqualTo(lobbyId);
            assertThat(lobby.path("participants").get(0).path("accountId").isIntegralNumber()).isTrue();
            assertThat(lobby.path("status").asText()).isEqualTo("waiting");
            assertThat(lobby.path("playerCount").asInt()).isEqualTo(1);
            assertThat(lobby.path("followUpsEnabled").asBoolean()).isTrue();
            assertThat(lobby.path("everyoneReady").asBoolean()).isFalse();
            assertThat(lobby.path("participants").get(0).path("gameMaster").asBoolean()).isTrue();
            assertThat(lobby.path("participants").get(0).path("ready").asBoolean()).isFalse();

            assertThat(user.post("/api/lobbies", cityRequest(database)).statusCode()).isEqualTo(201);
        }
    }

    @Test
    void creationRejectsInvalidSettingsAndAuthorityWithoutPartialRows() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var user = login(context, "admin@athens.test");
            long cityGame = idByTitle(database, "prepared_games", CITY_TITLE);
            long museumGame = idByTitle(database, "prepared_games", MUSEUM_TITLE);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1,"accountId":2}
                    """.formatted(cityGame)).statusCode()).isEqualTo(400);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1,"followUpsEnabled":true}
                    """.formatted(museumGame)).statusCode()).isEqualTo(400);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1,"capacity":8}
                    """.formatted(cityGame)).statusCode()).isEqualTo(400);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1.5}
                    """.formatted(cityGame)).statusCode()).isEqualTo(400);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1}
                    """.formatted(Long.MAX_VALUE)).statusCode()).isEqualTo(404);
            assertThat(count(connection, "SELECT count(*) FROM athens.lobbies")).isEqualTo(4);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1}
                    """.formatted(museumGame)).statusCode()).isEqualTo(201);
            assertThat(user.post("/api/lobbies", """
                    {"gameId":%d,"version":1}
                    """.formatted(museumGame)).statusCode()).isEqualTo(409);
            assertThat(count(connection, "SELECT count(*) FROM athens.lobbies")).isEqualTo(5);
        }
    }

    @Test
    void invitationJoinReadinessAndStartRemainPrivateAndIdempotent() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var gm = login(context, "user@athens.test");
            var create = gm.post("/api/lobbies", cityRequest(database));
            long lobbyId = responseId(create);
            JsonNode invitation = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body());
            String token = invitation.path("invitationToken").asText();
            assertThat(token).isNotBlank();
            assertThat(token).hasSize(8).matches("[A-Za-z0-9_-]{8}");
            assertThat(invitation.path("invitationToken").isTextual()).isTrue();
            assertThat(invitation.path("lobbyId").isIntegralNumber()).isTrue();

            var player = login(context, "admin@athens.test");
            assertThat(player.post("/api/lobbies/join", "{\"invitationToken\":\"123456789\"}").statusCode())
                    .isEqualTo(400);
            assertThat(player.post("/api/lobbies/join", "{\"invitationToken\":\"invalid\"}").statusCode())
                    .isEqualTo(404);
            var joined = player.post("/api/lobbies/join", "{\"invitationToken\":\"" + token + "\"}");
            assertThat(joined.statusCode()).isEqualTo(200);
            assertThat(responseId(joined)).isEqualTo(lobbyId);
            var retry = player.post("/api/lobbies/join", "{\"invitationToken\":\"" + token + "\"}");
            assertThat(retry.statusCode()).isEqualTo(200);
            assertThat(JSON.readTree(retry.body()).path("playerCount").asInt()).isEqualTo(2);
            try (var inactive = connection.prepareStatement("""
                    UPDATE athens.lobby_account SET active = FALSE
                    WHERE lobby_id = ? AND account_id = (SELECT id FROM athens.accounts WHERE email = ?)
                    """)) {
                inactive.setLong(1, lobbyId);
                inactive.setString(2, "admin@athens.test");
                assertThat(inactive.executeUpdate()).isEqualTo(1);
            }
            assertThat(player.post("/api/lobbies/join", "{\"invitationToken\":\"" + token + "\"}").statusCode())
                    .isEqualTo(409);
            try (var reactivateForTest = connection.prepareStatement("""
                    UPDATE athens.lobby_account SET active = TRUE
                    WHERE lobby_id = ? AND account_id = (SELECT id FROM athens.accounts WHERE email = ?)
                    """)) {
                reactivateForTest.setLong(1, lobbyId);
                reactivateForTest.setString(2, "admin@athens.test");
                assertThat(reactivateForTest.executeUpdate()).isEqualTo(1);
            }
            for (JsonNode member : JSON.readTree(retry.body()).path("participants")) {
                assertThat(member.path("teamNumber").asInt()).isEqualTo(1);
            }

            assertThat(player.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true,\"accountId\":\"x\"}")
                    .statusCode()).isEqualTo(400);
            assertThat(player.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(player.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}").statusCode()).isEqualTo(409);
            assertThat(gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + ",\"gameId\":\"x\"}").statusCode())
                    .isEqualTo(400);
            assertThat(gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}").statusCode()).isEqualTo(409);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);

            var started = gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
            assertThat(started.statusCode()).isEqualTo(200);
            JsonNode first = JSON.readTree(started.body());
            assertThat(first.path("status").asText()).isEqualTo("playing");
            assertThat(first.path("playSessionId").isIntegralNumber()).isTrue();
            assertThat(started.body()).doesNotContain("answer").doesNotContain("coordinate");
            assertThat(player.post("/api/lobbies/join", "{\"invitationToken\":\"" + token + "\"}")
                    .statusCode()).isEqualTo(200);
            var session = session(connection, lobbyId);
            JsonNode frozen = JSON.readTree(session.snapshot());
            assertThat(frozen.path("rules").path("mode").asText()).isEqualTo("CITY");
            assertThat(frozen.path("gameVersion").asInt()).isEqualTo(1);
            assertThat(frozen.path("content").path("title").asText()).isEqualTo("The Marble Messenger");
            assertThat(frozen.path("rules").path("followUpsEnabled").asBoolean()).isTrue();
            assertThat(frozen.path("rules").path("durationMinutes").asInt()).isEqualTo(30);
            assertThat(frozen.path("content").path("questions").size()).isEqualTo(3);
            assertThat(frozen.path("content").path("questions").get(0).path("answer").asText()).isNotBlank();
            assertThat(session.deadline()).isEqualTo(session.startedAt().plusMinutes(30));
            assertThat(OffsetDateTime.parse(first.path("startedAt").asText())).isEqualTo(session.startedAt());
            assertThat(OffsetDateTime.parse(first.path("deadline").asText())).isEqualTo(session.deadline());

            long cityGame = idByTitle(database, "prepared_games", CITY_TITLE);
            try (var update = connection.prepareStatement("""
                    UPDATE athens.prepared_games SET available = FALSE, title = 'Changed after start'
                    WHERE id = ?
                    """)) {
                update.setLong(1, cityGame);
                assertThat(update.executeUpdate()).isEqualTo(1);
            }
            try (var update = connection.prepareStatement("""
                    UPDATE athens.prepared_questions SET answer = 'Changed after start' WHERE game_id = ?
                    """)) {
                update.setLong(1, cityGame);
                assertThat(update.executeUpdate()).isEqualTo(3);
            }
            var repeated = gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
            assertThat(repeated.statusCode()).isEqualTo(200);
            JsonNode second = JSON.readTree(repeated.body());
            assertThat(second.path("playSessionId").asText()).isEqualTo(first.path("playSessionId").asText());
            assertThat(second.path("startedAt").asText()).isEqualTo(first.path("startedAt").asText());
            assertThat(second.path("deadline").asText()).isEqualTo(first.path("deadline").asText());
            assertThat(session(connection, lobbyId)).isEqualTo(session);
            assertThat(sessionCount(connection, lobbyId)).isEqualTo(1);
            assertThat(gm.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(200);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":false}")
                    .statusCode()).isEqualTo(409);

            context.close();
            try (var restarted = start(database, "local", "prepared-game-fixtures")) {
                var restartedGm = login(restarted, "user@athens.test");
                var afterRestart = restartedGm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
                assertThat(afterRestart.statusCode()).isEqualTo(200);
                JsonNode restartedBody = JSON.readTree(afterRestart.body());
                assertThat(restartedBody.path("playSessionId").asText()).isEqualTo(first.path("playSessionId").asText());
                assertThat(restartedBody.path("startedAt").asText()).isEqualTo(first.path("startedAt").asText());
                assertThat(restartedBody.path("deadline").asText()).isEqualTo(first.path("deadline").asText());
                assertThat(session(connection, lobbyId)).isEqualTo(session);
                assertThat(restartedGm.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(200);
            }
        }
    }

    @Test
    void museumMembershipsAreReadyAndConcurrentCreationCannotExceedLimit() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.execute("DELETE FROM athens.lobbies WHERE title LIKE 'Sample:%'");
            var user = login(context, "user@athens.test");
            var admin = login(context, "admin@athens.test");
            var results = race(
                    () -> user.post("/api/lobbies", museumRequest(database)),
                    () -> user.post("/api/lobbies", museumRequest(database)));
            assertThat(results.stream().map(HttpResponse::statusCode).sorted().toList()).containsExactly(201, 409);

            var created = results.stream().filter(response -> response.statusCode() == 201).findFirst().orElseThrow();
            long lobbyId = responseId(created);
            JsonNode body = JSON.readTree(created.body());
            assertThat(body.path("followUpsEnabled").asBoolean()).isFalse();
            assertThat(body.path("participants").get(0).path("ready").asBoolean()).isTrue();
            assertThat(body.path("status").asText()).isEqualTo("waiting");
            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":false}")
                    .statusCode()).isEqualTo(404);
            var join = admin.post("/api/lobbies/join", "{\"invitationToken\":\""
                    + JSON.readTree(user.get("/api/lobbies/" + lobbyId + "/invitation").body())
                            .path("invitationToken").asText()
                    + "\"}");
            assertThat(join.statusCode()).isEqualTo(200);
            JsonNode members = JSON.readTree(join.body()).path("participants");
            assertThat(members.size()).isEqualTo(2);
            assertThat(List.of(members.get(0).path("teamNumber").asInt(), members.get(1).path("teamNumber").asInt()))
                    .containsExactlyInAnyOrder(1, 2);
            assertThat(members.get(0).path("ready").asBoolean()).isTrue();
            assertThat(members.get(1).path("ready").asBoolean()).isTrue();
            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":false}")
                    .statusCode()).isEqualTo(409);
            assertThat(user.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}").statusCode()).isEqualTo(200);
        }
    }

    @Test
    void concurrentCityJoinsRespectCapacity() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures")) {
            createAccount(context, database, "third@athens.test", "third-password");
            var gm = login(context, "user@athens.test");
            var first = login(context, "admin@athens.test");
            var second = login(context, "third@athens.test", "third-password");
            long lobbyId = responseId(gm.post("/api/lobbies", cityRequest(database)));
            String invitation = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body())
                    .path("invitationToken").asText();
            var joins = race(
                    () -> first.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}"),
                    () -> second.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}"));
            assertThat(joins.stream().map(HttpResponse::statusCode).sorted().toList()).containsExactly(200, 409);

            var player = joins.get(0).statusCode() == 200 ? first : second;
            assertThat(player.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(JSON.readTree(gm.get("/api/lobbies/" + lobbyId).body()).path("playerCount").asInt())
                    .isEqualTo(2);
        }
    }

    @Test
    void adminReadinessVersusUserStartHasOneSerializedOutcome() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var gm = login(context, "user@athens.test");
            var admin = login(context, "admin@athens.test");
            long lobbyId = responseId(gm.post("/api/lobbies", cityRequest(database)));
            String invitation = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body())
                    .path("invitationToken").asText();
            assertThat(admin.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}")
                    .statusCode()).isEqualTo(200);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);

            var raced = race(
                    () -> admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":false}"),
                    () -> gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}"));
            int readinessStatus = raced.get(0).statusCode();
            int startStatus = raced.get(1).statusCode();
            assertThat(List.of(readinessStatus, startStatus)).containsExactlyInAnyOrder(200, 409);
            JsonNode afterRace = JSON.readTree(gm.get("/api/lobbies/" + lobbyId).body());
            if (afterRace.path("status").asText().equals("playing")) {
                assertThat(readinessStatus).isEqualTo(409);
                assertThat(startStatus).isEqualTo(200);
            } else {
                assertThat(afterRace.path("status").asText()).isEqualTo("waiting");
                assertThat(readinessStatus).isEqualTo(200);
                assertThat(startStatus).isEqualTo(409);
                assertThat(sessionCount(connection, lobbyId)).isZero();
                assertThat(participantReady(afterRace, false)).isFalse();
                assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                        .statusCode()).isEqualTo(200);
                assertThat(gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}").statusCode()).isEqualTo(200);
            }

            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":false}")
                    .statusCode()).isEqualTo(409);
            JsonNode frozen = JSON.readTree(session(connection, lobbyId).snapshot()).path("participants");
            assertThat(frozen.size()).isEqualTo(2);
            assertThat(frozen.get(0).path("ready").asBoolean()).isTrue();
            assertThat(frozen.get(1).path("ready").asBoolean()).isTrue();
        }
    }

    @Test
    void invitationRetryLocksFreshLobbyAfterConcurrentStart() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var blocker = connect(database)) {
            var gm = login(context, "user@athens.test");
            var admin = login(context, "admin@athens.test");
            long lobbyId = responseId(gm.post("/api/lobbies", cityRequest(database)));
            String invitation = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body())
                    .path("invitationToken").asText();
            assertThat(admin.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}")
                    .statusCode()).isEqualTo(200);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);

            blocker.setAutoCommit(false);
            try (var lock = blocker.prepareStatement(
                    "SELECT id FROM athens.accounts WHERE email = ? FOR UPDATE")) {
                lock.setString(1, "admin@athens.test");
                try (var result = lock.executeQuery()) {
                    assertThat(result.next()).isTrue();
                }
            }
            var executor = Executors.newSingleThreadExecutor();
            try {
                Future<HttpResponse<String>> joinRetry = executor.submit(
                        () -> admin.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}"));
                await().atMost(Duration.ofSeconds(10)).until(() -> waitingAccountLocks(database) > 0);

                var started = gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
                assertThat(started.statusCode()).isEqualTo(200);
                blocker.commit();

                var retried = joinRetry.get();
                assertThat(retried.statusCode()).isEqualTo(200);
                JsonNode joined = JSON.readTree(retried.body());
                assertThat(joined.path("status").asText()).isEqualTo("playing");
                assertThat(joined.path("playSessionId").asText())
                        .isEqualTo(JSON.readTree(started.body()).path("playSessionId").asText());
                assertThat(joined.path("playerCount").asInt()).isEqualTo(2);
            } finally {
                executor.shutdownNow();
            }
        }
    }

    @Test
    void detailsReadsConsistentWaitingOrStartedStateDuringConcurrentStart() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures")) {
            var gm = login(context, "user@athens.test");
            var admin = login(context, "admin@athens.test");
            long lobbyId = responseId(gm.post("/api/lobbies", cityRequest(database)));
            String invitation = JSON.readTree(gm.get("/api/lobbies/" + lobbyId + "/invitation").body())
                    .path("invitationToken").asText();
            assertThat(admin.post("/api/lobbies/join", "{\"invitationToken\":\"" + invitation + "\"}")
                    .statusCode()).isEqualTo(200);
            assertThat(gm.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);
            assertThat(admin.put("/api/lobbies/readiness", "{\"lobbyId\":" + lobbyId + ",\"ready\":true}")
                    .statusCode()).isEqualTo(200);

            var executor = Executors.newFixedThreadPool(9);
            try {
                var gate = new CountDownLatch(1);
                List<Future<HttpResponse<String>>> reads = new ArrayList<>();
                for (int i = 0; i < 8; i++) {
                    reads.add(executor.submit(() -> {
                        gate.await();
                        return gm.get("/api/lobbies/" + lobbyId);
                    }));
                }
                Future<HttpResponse<String>> start = executor.submit(() -> {
                    gate.await();
                    return gm.post("/api/lobbies/start", "{\"lobbyId\":" + lobbyId + "}");
                });
                gate.countDown();
                assertThat(start.get().statusCode()).isEqualTo(200);
                for (Future<HttpResponse<String>> read : reads) {
                    var response = read.get();
                    assertThat(response.statusCode()).isEqualTo(200);
                    assertDetailsConsistent(JSON.readTree(response.body()));
                }
            } finally {
                executor.shutdownNow();
            }
        }
    }

    private String cityRequest(String database) throws Exception {
        return "{\"gameId\":" + idByTitle(database, "prepared_games", CITY_TITLE) + ",\"version\":1}";
    }

    private String museumRequest(String database) throws Exception {
        return "{\"gameId\":" + idByTitle(database, "prepared_games", MUSEUM_TITLE) + ",\"version\":1}";
    }

    private static long count(Connection connection, String sql) throws Exception {
        try (var statement = connection.createStatement(); var result = statement.executeQuery(sql)) {
            result.next();
            return result.getLong(1);
        }
    }

    private static SessionRow session(Connection connection, long lobbyId) throws Exception {
        try (var statement = connection.prepareStatement("""
                SELECT snapshot::text, started_at, deadline FROM athens.play_sessions WHERE lobby_id = ?
                """)) {
            statement.setLong(1, lobbyId);
            try (var result = statement.executeQuery()) {
                assertThat(result.next()).isTrue();
                return new SessionRow(
                        result.getString(1),
                        result.getObject(2, OffsetDateTime.class),
                        result.getObject(3, OffsetDateTime.class));
            }
        }
    }

    private static long sessionCount(Connection connection, long lobbyId) throws Exception {
        try (var statement = connection.prepareStatement(
                "SELECT count(*) FROM athens.play_sessions WHERE lobby_id = ?")) {
            statement.setLong(1, lobbyId);
            try (var result = statement.executeQuery()) {
                result.next();
                return result.getLong(1);
            }
        }
    }

    private long waitingAccountLocks(String database) throws Exception {
        try (var monitor = connect(database);
             var statement = monitor.createStatement();
             var result = statement.executeQuery("""
                     SELECT count(*) FROM pg_stat_activity
                     WHERE datname = current_database()
                       AND wait_event_type = 'Lock'
                       AND query ILIKE '%accounts%'
                     """)) {
            result.next();
            return result.getLong(1);
        }
    }

    private static boolean participantReady(JsonNode lobby, boolean gameMaster) {
        for (JsonNode member : lobby.path("participants")) {
            if (member.path("gameMaster").asBoolean() == gameMaster) {
                return member.path("ready").asBoolean();
            }
        }
        throw new AssertionError("Expected participant was not returned");
    }

    private static void assertDetailsConsistent(JsonNode details) {
        if (details.path("status").asText().equals("waiting")) {
            assertThat(details.path("playSessionId").isNull()).isTrue();
            assertThat(details.path("startedAt").isNull()).isTrue();
            assertThat(details.path("deadline").isNull()).isTrue();
        } else {
            assertThat(details.path("status").asText()).isEqualTo("playing");
            assertThat(details.path("playSessionId").asText()).isNotBlank();
            assertThat(details.path("startedAt").asText()).isNotBlank();
            assertThat(details.path("deadline").asText()).isNotBlank();
        }
    }

    private void createAccount(
            ConfigurableApplicationContext context, String database, String email, String password) throws Exception {
        String hash = context.getBean(PasswordEncoder.class).encode(password);
        try (var connection = connect(database);
             var statement = connection.prepareStatement("""
                     INSERT INTO athens.accounts (email, password_hash) VALUES (?, ?) RETURNING id
                     """)) {
            statement.setString(1, email);
            statement.setString(2, hash);
            long accountId;
            try (var inserted = statement.executeQuery()) {
                assertThat(inserted.next()).isTrue();
                accountId = inserted.getLong(1);
            }
            try (var role = connection.prepareStatement("""
                    INSERT INTO athens.account_role (account_id, role_id)
                    SELECT ?, id FROM athens.roles WHERE name = 'USER'
                    """)) {
                role.setLong(1, accountId);
                role.executeUpdate();
            }
        }
    }

    private static List<HttpResponse<String>> race(
            Callable<HttpResponse<String>> first, Callable<HttpResponse<String>> second) throws Exception {
        var executor = Executors.newFixedThreadPool(2);
        try {
            var gate = new CountDownLatch(1);
            var left = executor.submit(() -> {
                gate.await();
                return first.call();
            });
            var right = executor.submit(() -> {
                gate.await();
                return second.call();
            });
            gate.countDown();
            return List.of(left.get(), right.get());
        } finally {
            executor.shutdownNow();
        }
    }

    private record SessionRow(String snapshot, OffsetDateTime startedAt, OffsetDateTime deadline) {
    }
}
