package com.athensgame.platform;

import java.util.UUID;
import java.time.OffsetDateTime;

import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.repositories.PlaySessionRepository;
import com.athensgame.platform.services.PreparedGameService;
import liquibase.Contexts;
import liquibase.LabelExpression;
import liquibase.Liquibase;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.testcontainers.junit.jupiter.Testcontainers;
import tools.jackson.databind.ObjectMapper;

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

    @ParameterizedTest
    @ValueSource(strings = {"CITY", "MUSEUM"})
    void migrationRetainsEnglishContentAndFrozenSessionTimings(String mode) throws Exception {
        String database = createDatabase();
        try (var connection = connect(database);
             var resources = new ClassLoaderResourceAccessor();
             var liquibase = new Liquibase("db/changelog/db.changelog-master.yaml",
                     resources, new JdbcConnection(connection))) {
            liquibase.update(3, new Contexts(), new LabelExpression());
        }
        UUID sessionId = UUID.randomUUID();
        OffsetDateTime startedAt = OffsetDateTime.parse("2026-11-14T20:00:00Z");
        String legacySnapshot = """
                {
                  "gameId":"%s","gameVersion":1,
                  "rules":{"mode":"%s","capacity":2,"followUpsEnabled":false,"durationMinutes":30},
                  "participants":[],
                  "content":{
                    "gameId":"%s","version":1,"mode":"%s",
                    "titleEn":"Frozen title","titleEl":"Discarded title",
                    "descriptionEn":"Frozen description","descriptionEl":"Discarded description",
                    "rules":{"mode":"%s","durationMinutes":30,"playerCapacity":2},
                    "threads":%s,
                    "questions":[{
                      "id":"40000000-0000-0000-0000-000000000001","position":1,"locationId":null,
                      "promptEn":"Frozen prompt","promptEl":"Discarded prompt",
                      "answerEn":"Owl","answerEl":"Discarded answer",
                      "explanationEn":"Frozen explanation","explanationEl":"Discarded explanation",
                      "provenanceEn":"Frozen source","provenanceEl":"Discarded source",
                      "answerOptions":[
                        {"position":1,"textEn":"Owl","textEl":"Discarded option","correct":true},
                        {"position":2,"textEn":"Stone","textEl":"Discarded option","correct":false}
                      ]
                    }]
                  }
                }
                """.formatted(CITY_ID, mode, CITY_ID, mode, mode, mode.equals("CITY") ? """
                [{"position":1,"locations":[{
                  "id":"40000000-0000-0000-0000-000000000002","position":1,
                  "latitude":37.97,"longitude":23.72,"arrivalRadiusMeters":35,
                  "clueEn":"Frozen clue","clueEl":"Discarded clue","siteValidated":true
                }]}]
                """ : "[]");
        try (var connection = connect(database); var statement = connection.createStatement()) {
            statement.executeUpdate("""
                    WITH game AS (
                        INSERT INTO athens.prepared_games
                            (id, version, mode_id, title_en, title_el, description_en, description_el)
                        SELECT '%s', 1, id, 'Retained title', 'Discarded title',
                            'Retained description', 'Discarded description'
                        FROM athens.game_modes WHERE name = '%s' RETURNING id
                    ), thread AS (
                        INSERT INTO athens.prepared_threads (id, game_id, position)
                        SELECT gen_random_uuid(), id, 1 FROM game RETURNING id, game_id
                    ), location AS (
                        INSERT INTO athens.prepared_locations
                            (id, game_id, thread_id, position, latitude, longitude,
                             arrival_radius_meters, clue_en, clue_el)
                        SELECT gen_random_uuid(), game_id, id, 1, 37.97, 23.72, 35,
                            'Retained clue', 'Discarded clue' FROM thread RETURNING id, game_id
                    ), question AS (
                        INSERT INTO athens.prepared_questions
                            (id, game_id, location_id, position, prompt_en, prompt_el, answer_en, answer_el,
                             explanation_en, explanation_el, provenance_en, provenance_el)
                        SELECT gen_random_uuid(), game_id, id, 1, 'Retained prompt', 'Discarded prompt',
                            'Owl', 'Discarded answer', 'Retained explanation', 'Discarded explanation',
                            'Retained source', 'Discarded source' FROM location RETURNING id
                    )
                    INSERT INTO athens.prepared_answer_options
                        (id, question_id, position, text_en, text_el, correct)
                    SELECT gen_random_uuid(), id, 1, 'Owl', 'Discarded option', TRUE FROM question
                    """.formatted(CITY_ID, mode));
            statement.executeUpdate("""
                    INSERT INTO athens.lobbies (id, mode_id, title, status_id, capacity, invitation_token)
                    SELECT '%s', id, 'Existing lobby',
                        (SELECT id FROM athens.lobby_statuses WHERE name = 'PLAYING'), 2, '%s'
                    FROM athens.game_modes WHERE name = '%s'
                    """.formatted(sessionId, UUID.randomUUID(), mode));
            try (var insert = connection.prepareStatement("""
                    INSERT INTO athens.play_sessions (id, lobby_id, snapshot, started_at, deadline)
                    VALUES (?, ?, ?::jsonb, ?, ?)
                    """)) {
                insert.setObject(1, sessionId);
                insert.setObject(2, sessionId);
                insert.setString(3, legacySnapshot);
                insert.setObject(4, startedAt);
                insert.setObject(5, startedAt.plusMinutes(30));
                insert.executeUpdate();
            }
        }
        for (int restart = 0; restart < 2; restart++) {
            try (var context = start(database, "local");
                 var connection = connect(database); var statement = connection.createStatement()) {
                var session = context.getBean(PlaySessionRepository.class).findById(sessionId).orElseThrow();
                assertThat(session.startedAt()).isEqualTo(startedAt);
                assertThat(session.deadline()).isEqualTo(startedAt.plusMinutes(30));
                var content = session.snapshot().content();
                assertThat(content.title()).isEqualTo("Frozen title");
                assertThat(content.description()).isEqualTo("Frozen description");
                assertThat(content.questions().getFirst().prompt()).isEqualTo("Frozen prompt");
                assertThat(content.questions().getFirst().answer()).isEqualTo("Owl");
                assertThat(content.questions().getFirst().explanation()).isEqualTo("Frozen explanation");
                assertThat(content.questions().getFirst().provenance()).isEqualTo("Frozen source");
                assertThat(content.questions().getFirst().answerOptions())
                        .extracting(PreparedGameSnapshot.AnswerOptionContent::text).containsExactly("Owl", "Stone");
                if (mode.equals("CITY")) {
                    assertThat(content.threads().getFirst().locations().getFirst().clue()).isEqualTo("Frozen clue");
                    assertThat(content.threads().getFirst().locations().getFirst().latitude()).isEqualTo(37.97);
                } else {
                    assertThat(content.threads()).isEmpty();
                }
                try (var result = statement.executeQuery("""
                        SELECT g.title, g.description, l.clue, q.prompt, q.answer, q.explanation, q.provenance, o.text
                        FROM athens.prepared_games g
                        JOIN athens.prepared_locations l ON l.game_id = g.id
                        JOIN athens.prepared_questions q ON q.location_id = l.id
                        JOIN athens.prepared_answer_options o ON o.question_id = q.id
                        """)) {
                    assertThat(result.next()).isTrue();
                    assertThat(result.getString(1)).isEqualTo("Retained title");
                    assertThat(result.getString(2)).isEqualTo("Retained description");
                    assertThat(result.getString(3)).isEqualTo("Retained clue");
                    assertThat(result.getString(4)).isEqualTo("Retained prompt");
                    assertThat(result.getString(5)).isEqualTo("Owl");
                    assertThat(result.getString(6)).isEqualTo("Retained explanation");
                    assertThat(result.getString(7)).isEqualTo("Retained source");
                    assertThat(result.getString(8)).isEqualTo("Owl");
                }
                try (var result = statement.executeQuery("SELECT snapshot FROM athens.play_sessions")) {
                    assertThat(result.next()).isTrue();
                    var migrated = new ObjectMapper().readTree(result.getString(1));
                    var legacy = new ObjectMapper().readTree(legacySnapshot);
                    assertThat(migrated.path("rules")).isEqualTo(legacy.path("rules"));
                    assertThat(migrated.path("participants")).isEqualTo(legacy.path("participants"));
                    assertThat(result.getString(1)).doesNotContain("Discarded", "titleEn", "answerEn", "textEl");
                }
                try (var result = statement.executeQuery("""
                        SELECT column_name FROM information_schema.columns
                        WHERE table_schema = 'athens' AND table_name LIKE 'prepared_%'
                            AND right(column_name, 3) IN ('_en', '_el')
                        """)) {
                    assertThat(result.next()).isFalse();
                }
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
