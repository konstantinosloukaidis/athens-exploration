package com.athensgame.platform;

import java.util.UUID;

import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.services.PreparedGameService;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
class PreparedGameIntegrationTest extends Epic2IntegrationSupport {

    private static final UUID CITY_ID = UUID.fromString("30000000-0000-0000-0000-000000000001");
    private static final UUID MUSEUM_ID = UUID.fromString("30000000-0000-0000-0000-000000000002");

    @Test
    void catalogIsAuthenticatedAndModeFiltered() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures")) {
            assertThat(anonymousGet(context, "/api/games?mode=city").statusCode()).isEqualTo(401);
            var user = login(context, "user@athens.test");
            assertThat(user.get("/api/games").statusCode()).isEqualTo(400);

            var catalog = user.get("/api/games?mode=city");
            assertThat(catalog.statusCode()).isEqualTo(200);
            assertThat(catalog.body())
                    .contains("\"mode\":\"city\"", "\"title\":\"The Marble Messenger\"",
                            "\"description\":\"Follow a fictional courier through three clues in ancient Athens.\"")
                    .doesNotContain("\"en\":", "\"el\":")
                    .doesNotContain("\"mode\":\"museum\"", "answer", "latitude", "longitude", "aiGenerated");
            assertThat(user.get("/api/games?mode=other").statusCode()).isEqualTo(400);

            var details = user.get("/api/games/" + CITY_ID);
            assertThat(details.statusCode()).isEqualTo(200);
            assertThat(details.body())
                    .contains("\"version\":1", "\"demo\":true", "optionalFollowUpsUnscored",
                            "\"title\":\"The Marble Messenger\"")
                    .doesNotContain("\"en\":", "\"el\":")
                    .doesNotContain("answer", "latitude", "longitude", "aiGenerated", "provenance");
            assertThat(user.get("/api/games/" + MUSEUM_ID).body()).contains("\"questionCount\":5");
        }
    }

    @Test
    void unavailableAndIncompleteGamesCannotBeSelected() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var user = login(context, "user@athens.test");
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET available = FALSE WHERE id = '" + CITY_ID + "'");
            }
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(404);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET available = TRUE WHERE id = '" + CITY_ID + "'");
                statement.executeUpdate("""
                        UPDATE athens.prepared_questions SET prompt = ''
                        WHERE game_id = '%s' AND position = 1
                        """.formatted(CITY_ID));
            }
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(404);
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain(CITY_ID.toString());
        }
    }

    @Test
    void cityLocationsRequireCompleteLinkedQuestions() throws Exception {
        assertCityUnavailableAfterMutation("""
                DELETE FROM athens.prepared_questions
                WHERE game_id = '%s' AND location_id = (
                    SELECT l.id
                    FROM athens.prepared_locations l
                    JOIN athens.prepared_threads t ON t.id = l.thread_id
                    WHERE l.game_id = '%s' AND t.position = 1 AND l.position = 1
                )
                """.formatted(CITY_ID, CITY_ID));
        assertCityUnavailableAfterMutation("""
                UPDATE athens.prepared_questions SET location_id = NULL
                WHERE game_id = '%s' AND position = 1
                """.formatted(CITY_ID));
    }

    @Test
    void realCityGamesRequireEverySiteToBeValidated() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var user = login(context, "user@athens.test");
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET demo = FALSE WHERE id = '" + CITY_ID + "'");
            }
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain(CITY_ID.toString());
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(404);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("""
                        UPDATE athens.prepared_locations SET site_validated = TRUE WHERE game_id = '%s'
                        """.formatted(CITY_ID));
            }
            assertThat(user.get("/api/games?mode=city").body()).contains(CITY_ID.toString());
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(200);
        }
    }

    @Test
    void productionExcludesDemoFixtures() throws Exception {
        String database = createDatabase();
        try (var fixtures = start(database, "local", "prepared-game-fixtures")) {
            assertThat(login(fixtures, "user@athens.test").get("/api/games?mode=city").body())
                    .contains(CITY_ID.toString());
        }
        try (var production = start(database, "production")) {
            var user = login(production, "user@athens.test");
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain(CITY_ID.toString());
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(404);
        }
    }

    @Test
    void freezesCompleteImmutableSnapshots() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures")) {
            PreparedGameService service = context.getBean(PreparedGameService.class);
            PreparedGameSnapshot city = service.freezeAvailable(CITY_ID, 1);
            assertThat(city.mode()).isEqualTo(com.athensgame.platform.models.enums.GameMode.CITY);
            assertThat(city.rules().city().locationsPerThread()).containsExactly(2, 1);
            assertThat(city.threads()).extracting(thread -> thread.locations().size()).containsExactly(2, 1);
            assertThat(city.threads().getFirst().locations().getFirst().latitude()).isBetween(-90.0, 90.0);
            assertThat(city.questions()).allSatisfy(question -> {
                assertThat(question.prompt()).isNotBlank();
                assertThat(question.answerOptions()).anySatisfy(option -> assertThat(option.correct()).isTrue());
                assertThat(question.provenance()).isNotBlank();
            });
            assertThatThrownBy(() -> city.threads().clear()).isInstanceOf(UnsupportedOperationException.class);

            PreparedGameSnapshot museum = service.freezeAvailable(MUSEUM_ID, 1);
            assertThat(museum.mode()).isEqualTo(com.athensgame.platform.models.enums.GameMode.MUSEUM);
            assertThat(museum.questions()).hasSize(5);
            assertThat(museum.questions()).allSatisfy(question -> {
                assertThat(question.prompt()).isNotBlank();
                assertThat(question.explanation()).isNotBlank();
            });
        }
    }

    @Test
    void fixturesAreIdempotentAndPreservePreparedRowsAndLobbies() throws Exception {
        String database = createDatabase();
        try (var first = start(database, "local", "prepared-game-fixtures", "lobby-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.executeUpdate("""
                    UPDATE athens.prepared_games SET title = 'Preserved catalog row' WHERE id = '%s'
                    """.formatted(CITY_ID));
            statement.executeUpdate("""
                    UPDATE athens.lobbies
                    SET title = 'Preserved lobby state',
                        status_id = (SELECT id FROM athens.lobby_statuses WHERE name = 'PLAYING')
                    WHERE id = '00000000-0000-0000-0000-000000000201'
                    """);
        }
        try (var second = start(database, "local", "prepared-game-fixtures", "lobby-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            try (var result = statement.executeQuery("""
                    SELECT title FROM athens.prepared_games WHERE id = '%s'
                    """.formatted(CITY_ID))) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("Preserved catalog row");
            }
            try (var result = statement.executeQuery("""
                    SELECT l.title, s.name
                    FROM athens.lobbies l JOIN athens.lobby_statuses s ON s.id = l.status_id
                    WHERE l.id = '00000000-0000-0000-0000-000000000201'
                    """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("Preserved lobby state");
                assertThat(result.getString(2)).isEqualTo("PLAYING");
            }
            try (var result = statement.executeQuery("SELECT count(*) FROM athens.prepared_games")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(2);
            }
        }
    }

    private void assertCityUnavailableAfterMutation(String mutation) throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.executeUpdate(mutation);
            var user = login(context, "user@athens.test");
            assertThat(user.get("/api/games/" + CITY_ID).statusCode()).isEqualTo(404);
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain(CITY_ID.toString());
        }
    }
}
