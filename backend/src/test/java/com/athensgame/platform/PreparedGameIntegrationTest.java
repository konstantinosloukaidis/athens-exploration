package com.athensgame.platform;

import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.services.PreparedGameService;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
class PreparedGameIntegrationTest extends Epic2IntegrationSupport {

    private static final String CITY_TITLE = "The Marble Messenger";
    private static final String MUSEUM_TITLE = "The Archivist's Cabinet";

    @Test
    void catalogIsAuthenticatedAndModeFiltered() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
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
            long cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            long museumId = idByTitle(database, "prepared_games", MUSEUM_TITLE);
            assertThat(catalog.body()).contains("\"id\":" + cityId).doesNotContain("\"id\":\"");

            var details = user.get("/api/games/" + cityId);
            assertThat(details.statusCode()).isEqualTo(200);
            assertThat(details.body())
                    .contains("\"version\":1", "\"demo\":true", "\"premium\":false", "optionalFollowUpsUnscored",
                            "\"title\":\"The Marble Messenger\"")
                    .doesNotContain("\"en\":", "\"el\":")
                    .doesNotContain("answer", "latitude", "longitude", "aiGenerated", "provenance");
            assertThat(user.get("/api/games/" + museumId).body()).contains("\"questionCount\":5");
            statement.executeUpdate("UPDATE athens.prepared_games SET premium = TRUE WHERE id = " + cityId);
            assertThat(user.get("/api/games?mode=city").body()).contains("\"premium\":true");
            assertThat(user.get("/api/games/" + cityId).body()).contains("\"premium\":true");
        }
    }

    @Test
    void premiumIsMappedToCatalogAndDetails() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            long cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET premium = TRUE WHERE id = " + cityId);
            }
            var games = context.getBean(PreparedGameService.class);
            assertThat(games.findAvailable(com.athensgame.platform.models.enums.GameMode.CITY))
                    .filteredOn(game -> game.id().equals(cityId))
                    .singleElement()
                    .satisfies(game -> assertThat(game.premium()).isTrue());
            assertThat(games.findAvailable(cityId).premium()).isTrue();
        }
    }

    @Test
    void unavailableAndIncompleteGamesCannotBeSelected() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var user = login(context, "user@athens.test");
            long cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET available = FALSE WHERE id = " + cityId);
            }
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(404);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET available = TRUE WHERE id = " + cityId);
                statement.executeUpdate("""
                        UPDATE athens.prepared_questions SET prompt = ''
                        WHERE game_id = %d AND position = 1
                        """.formatted(cityId));
            }
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(404);
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain("\"id\":" + cityId);
        }
    }

    @Test
    void cityLocationsRequireCompleteLinkedQuestions() throws Exception {
        assertCityUnavailableAfterMutation(cityId -> """
                DELETE FROM athens.prepared_questions
                WHERE game_id = %d AND location_id = (
                    SELECT l.id
                    FROM athens.prepared_locations l
                    JOIN athens.prepared_threads t ON t.id = l.thread_id
                    WHERE l.game_id = %d AND t.position = 1 AND l.position = 1
                )
                """.formatted(cityId, cityId));
        assertCityUnavailableAfterMutation(cityId -> """
                UPDATE athens.prepared_questions SET location_id = NULL
                WHERE game_id = %d AND position = 1
                """.formatted(cityId));
    }

    @Test
    void realCityGamesRequireEverySiteToBeValidated() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database)) {
            var user = login(context, "user@athens.test");
            long cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("UPDATE athens.prepared_games SET demo = FALSE WHERE id = " + cityId);
            }
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain("\"id\":" + cityId);
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(404);
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("""
                        UPDATE athens.prepared_locations SET site_validated = TRUE WHERE game_id = %d
                        """.formatted(cityId));
            }
            assertThat(user.get("/api/games?mode=city").body()).contains("\"id\":" + cityId);
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(200);
        }
    }

    @Test
    void productionExcludesDemoFixtures() throws Exception {
        String database = createDatabase();
        long cityId;
        try (var fixtures = start(database, "local", "prepared-game-fixtures")) {
            cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            assertThat(login(fixtures, "user@athens.test").get("/api/games?mode=city").body())
                    .contains("\"id\":" + cityId);
        }
        try (var production = start(database, "production")) {
            var user = login(production, "user@athens.test");
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain("\"id\":" + cityId);
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(404);
        }
    }

    @Test
    void freezesCompleteImmutableSnapshots() throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures")) {
            PreparedGameService service = context.getBean(PreparedGameService.class);
            PreparedGameSnapshot city = service.freezeAvailable(idByTitle(database, "prepared_games", CITY_TITLE), 1);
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

            PreparedGameSnapshot museum = service.freezeAvailable(idByTitle(database, "prepared_games", MUSEUM_TITLE), 1);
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
        int fixtureLobbies;
        try (var first = start(database, "local", "prepared-game-fixtures", "lobby-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.executeUpdate("""
                    UPDATE athens.prepared_games SET description = 'Preserved catalog row' WHERE title = '%s'
                    """.formatted(CITY_TITLE));
            statement.executeUpdate("""
                    UPDATE athens.lobbies
                    SET capacity = 7,
                        status_id = (SELECT id FROM athens.lobby_statuses WHERE name = 'PLAYING')
                    WHERE title = 'Fixture: City - Shared Play'
                    """);
            try (var result = statement.executeQuery(
                    "SELECT count(*) FROM athens.lobbies WHERE title LIKE 'Fixture:%'")) {
                assertThat(result.next()).isTrue();
                fixtureLobbies = result.getInt(1);
            }
            assertThat(fixtureLobbies).isPositive();
        }
        try (var second = start(database, "local", "prepared-game-fixtures", "lobby-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            try (var result = statement.executeQuery("""
                    SELECT description FROM athens.prepared_games WHERE title = '%s'
                    """.formatted(CITY_TITLE))) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("Preserved catalog row");
            }
            try (var result = statement.executeQuery("""
                    SELECT l.capacity, s.name
                    FROM athens.lobbies l JOIN athens.lobby_statuses s ON s.id = l.status_id
                    WHERE l.title = 'Fixture: City - Shared Play'
                    """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(7);
                assertThat(result.getString(2)).isEqualTo("PLAYING");
            }
            try (var result = statement.executeQuery("SELECT count(*) FROM athens.prepared_games")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(2);
            }
            try (var result = statement.executeQuery(
                    "SELECT count(*) FROM athens.lobbies WHERE title LIKE 'Fixture:%'")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(fixtureLobbies);
            }
        }
    }

    private void assertCityUnavailableAfterMutation(java.util.function.LongFunction<String> mutation) throws Exception {
        String database = createDatabase();
        try (var context = start(database, "local", "prepared-game-fixtures");
             var connection = connect(database);
             var statement = connection.createStatement()) {
            long cityId = idByTitle(database, "prepared_games", CITY_TITLE);
            statement.executeUpdate(mutation.apply(cityId));
            var user = login(context, "user@athens.test");
            assertThat(user.get("/api/games/" + cityId).statusCode()).isEqualTo(404);
            assertThat(user.get("/api/games?mode=city").body()).doesNotContain("\"id\":" + cityId);
        }
    }
}
