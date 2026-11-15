package com.athensgame.platform;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.sql.Connection;
import java.sql.DriverManager;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.LobbyRepository;
import com.athensgame.platform.repositories.LobbyStateRepository;
import com.athensgame.platform.repositories.ModeRepository;
import com.athensgame.platform.services.AccountService;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

@Testcontainers
class PlatformIntegrationTest {

    private static final String DEMO_USER_PASSWORD = "user-demo-password";
    private static final String DEMO_ADMIN_PASSWORD = "admin-demo-password";
    private static final Pattern CSRF_TOKEN = Pattern.compile("\"token\":\"([^\"]+)\"");
    private static final Pattern CSRF_HEADER = Pattern.compile("\"headerName\":\"([^\"]+)\"");

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18.7")
            .withDatabaseName("platform_test")
            .withUsername("athens")
            .withPassword(UUID.randomUUID().toString());

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3)).build();

    @Test
    void readinessAndMigrationsSurviveApplicationRestart() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            var response = readiness(context);
            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(response.body()).isEqualTo("{\"status\":\"UP\"}");
            assertThat(baselineChangeCount(connection)).isEqualTo(2);
            try (var statement = connection.createStatement()) {
                var tables = statement.executeQuery(
                        "SELECT count(*) FROM pg_tables WHERE schemaname = 'athens'");
                tables.next();
                assertThat(tables.getInt(1)).isEqualTo(16);
                var indexes = statement.executeQuery("""
                        SELECT count(*) FROM pg_indexes
                        WHERE schemaname = 'athens'
                          AND tablename IN ('spring_session', 'spring_session_attributes')
                        """);
                indexes.next();
                assertThat(indexes.getInt(1)).isEqualTo(6);
                var nonBigintIds = statement.executeQuery("""
                        SELECT count(*) FROM information_schema.columns
                        WHERE table_schema = 'athens'
                          AND table_name NOT LIKE 'spring_session%'
                          AND (column_name = 'id' OR column_name LIKE '%\\_id' ESCAPE '\\'
                               OR column_name = 'selected_game_id')
                          AND data_type <> 'bigint'
                        """);
                nonBigintIds.next();
                assertThat(nonBigintIds.getInt(1)).isZero();
                var sequences = statement.executeQuery("""
                        SELECT count(*) FROM pg_sequences
                        WHERE schemaname = 'athens' AND sequencename LIKE '%\\_id\\_seq'
                        """);
                sequences.next();
                assertThat(sequences.getInt(1)).isEqualTo(12);
                statement.execute("CREATE TABLE athens.persistence_probe (id INTEGER PRIMARY KEY)");
                statement.execute("INSERT INTO athens.persistence_probe VALUES (1)");
            }
            System.out.println("Verified database runtime: "
                    + connection.getMetaData().getDatabaseProductVersion());
        }
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            assertThat(baselineChangeCount(connection)).isEqualTo(2);
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery("SELECT id FROM athens.persistence_probe")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(1);
            }
        }
    }

    @Test
    void databaseBaselineIsNotReappliedOnRestart() throws Exception {
        String database = createDatabase();
        long accountId;
        long lobbyId;
        try (var context = start(database, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement()) {
            long now = System.currentTimeMillis();
            try (var inserted = statement.executeQuery("""
                    INSERT INTO athens.accounts (email, password_hash)
                    VALUES ('preserved@athens.test', 'preserved-hash')
                    RETURNING id
                    """)) {
                assertThat(inserted.next()).isTrue();
                accountId = inserted.getLong(1);
            }
            statement.execute("""
                    INSERT INTO athens.account_role (account_id, role_id)
                    VALUES (%d, (SELECT id FROM athens.roles WHERE name = 'ADMIN'))
                    """.formatted(accountId));
            try (var session = connection.prepareStatement("""
                    INSERT INTO athens.spring_session
                        (primary_id, session_id, creation_time, last_access_time,
                         max_inactive_interval, expiry_time, principal_name)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """)) {
                session.setString(1, "00000000-0000-0000-0000-000000000901");
                session.setString(2, "00000000-0000-0000-0000-000000000902");
                session.setLong(3, now);
                session.setLong(4, now);
                session.setInt(5, 3600);
                session.setLong(6, now + 3_600_000);
                session.setString(7, "preserved@athens.test");
                session.executeUpdate();
            }
            lobbyId = insertLobby(connection, "CITY", "Preserved progress", "PLAYING", 2, OffsetDateTime.now());
            insertMembership(connection, lobbyId, accountId, "CITY", false, false);
        }

        try (var context = start(database, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement()) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            assertThat(baselineChangeCount(connection)).isEqualTo(2);
            try (var result = statement.executeQuery("""
                    SELECT password_hash FROM athens.accounts WHERE email = 'preserved@athens.test'
                    """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("preserved-hash");
            }
            try (var result = statement.executeQuery("""
                    SELECT roles.name FROM athens.account_role
                    JOIN athens.roles ON roles.id = account_role.role_id
                    WHERE account_id = %d
                    """.formatted(accountId))) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("ADMIN");
            }
            try (var result = statement.executeQuery("""
                    SELECT principal_name FROM athens.spring_session
                    WHERE primary_id = '00000000-0000-0000-0000-000000000901'
                    """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString(1)).isEqualTo("preserved@athens.test");
            }
            try (var result = statement.executeQuery("""
                    SELECT title, lobby_statuses.name AS status FROM athens.lobbies
                    JOIN athens.lobby_statuses ON lobby_statuses.id = lobbies.status_id
                    WHERE lobbies.id = %d
                    """.formatted(lobbyId))) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString("title")).isEqualTo("Preserved progress");
                assertThat(result.getString("status")).isEqualTo("PLAYING");
            }
            try (var result = statement.executeQuery("""
                    SELECT active FROM athens.lobby_account
                    WHERE lobby_id = %d AND account_id = %d
                    """.formatted(lobbyId, accountId))) {
                assertThat(result.next()).isTrue();
                assertThat(result.getBoolean(1)).isFalse();
            }
        }
    }

    @Test
    void lookupReferencesRejectUnknownIdsAndAcceptNewRoles() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            long roleId;
            try (var statement = connection.prepareStatement(
                    "INSERT INTO athens.roles (name) VALUES (?) RETURNING id")) {
                statement.setString(1, "RESEARCHER");
                try (var inserted = statement.executeQuery()) {
                    assertThat(inserted.next()).isTrue();
                    roleId = inserted.getLong(1);
                }
            }
            long userAccountId = accountId(connection, "user@athens.test");
            try (var statement = connection.prepareStatement(
                    "UPDATE athens.account_role SET role_id = ? WHERE account_id = ?")) {
                statement.setLong(1, roleId);
                statement.setLong(2, userAccountId);
                assertThat(statement.executeUpdate()).isEqualTo(1);
            }
            assertThat(context.getBean(AccountService.class).loadUserByUsername("user@athens.test").roles())
                    .containsExactly("RESEARCHER");

            long unknown = Long.MAX_VALUE;
            try (var statement = connection.prepareStatement(
                    "UPDATE athens.account_role SET role_id = ? WHERE account_id = ?")) {
                statement.setLong(1, unknown);
                statement.setLong(2, userAccountId);
                assertThatThrownBy(statement::executeUpdate)
                        .isInstanceOfSatisfying(java.sql.SQLException.class,
                                error -> assertThat(error.getSQLState()).isEqualTo("23503"));
            }
            assertThatThrownBy(() -> insertLobbyWithReferenceIds(connection, unknown,
                    lookupId(connection, "lobby_statuses", "WAITING")))
                    .isInstanceOfSatisfying(java.sql.SQLException.class,
                            error -> assertThat(error.getSQLState()).isEqualTo("23503"));
            assertThatThrownBy(() -> insertLobbyWithReferenceIds(connection,
                    lookupId(connection, "game_modes", "CITY"), unknown))
                    .isInstanceOfSatisfying(java.sql.SQLException.class,
                            error -> assertThat(error.getSQLState()).isEqualTo("23503"));
        }
    }

    @Test
    void invitationTokensMatchEightCharacterColumnAndIgnoreInactiveLobbies() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            var mode = context.getBean(ModeRepository.class).findByName(GameMode.CITY.name()).orElseThrow();
            var waiting = context.getBean(LobbyStateRepository.class)
                    .findByName(LobbyStatus.WAITING.name()).orElseThrow();
            Lobby lobby = context.getBean(LobbyRepository.class)
                    .saveAndFlush(new Lobby(mode, "Token persistence", waiting, 2));
            String token = lobby.invitationToken();
            assertThat(token).hasSize(8).matches("[A-Za-z0-9_-]{8}");
            assertThat(context.getBean(LobbyRepository.class).findLobbyIdByInvitationToken(token))
                    .contains(lobby.id());
            try (var update = connection.prepareStatement("UPDATE athens.lobbies SET active = FALSE WHERE id = ?")) {
                update.setLong(1, lobby.id());
                assertThat(update.executeUpdate()).isEqualTo(1);
            }
            assertThat(context.getBean(LobbyRepository.class).findLobbyIdByInvitationToken(token)).isEmpty();
        }
    }

    @Test
    void databaseOutageMakesReadinessFailAndRecovers() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of())) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            // Pause simulates an outage without reallocating Docker's published port.
            POSTGRES.getDockerClient().pauseContainerCmd(POSTGRES.getContainerId()).exec();
            try {
                var response = readiness(context);
                assertThat(response.statusCode()).isEqualTo(503);
                assertThat(response.body()).isEqualTo("{\"status\":\"DOWN\"}");
            } finally {
                POSTGRES.getDockerClient().unpauseContainerCmd(POSTGRES.getContainerId()).exec();
            }
            await().atMost(Duration.ofSeconds(30)).untilAsserted(
                    () -> assertThat(readiness(context).statusCode()).isEqualTo(200));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"DB_NAME", "DB_USER", "DB_PASSWORD"})
    void missingRequiredConfigurationFailsStartup(String variable) throws Exception {
        String database = createDatabase();
        var overrides = new HashMap<String, Object>();
        overrides.put(variable, null);
        assertThatThrownBy(() -> start(database, overrides))
                .hasStackTraceContaining("BindValidationException")
                .hasStackTraceContaining(variable);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", " "})
    void blankPasswordFailsValidation(String password) throws Exception {
        String database = createDatabase();
        assertThatThrownBy(() -> start(database, Map.of("DB_PASSWORD", password)))
                .hasStackTraceContaining("BindValidationException")
                .hasStackTraceContaining("password");
    }

    @Test
    void invalidMigrationFailsStartupAndPreservesPriorData() throws Exception {
        String database = createDatabase();
        var directory = Path.of("target", "invalid-migration-" + UUID.randomUUID());
        Files.createDirectories(directory);
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            try (var statement = connection.createStatement()) {
                statement.execute("CREATE TABLE athens.persistence_probe (id INTEGER PRIMARY KEY)");
                statement.execute("INSERT INTO athens.persistence_probe VALUES (1)");
            }
        }
        var brokenMigration = directory.resolve("broken-schema.sql");
        var changelog = directory.resolve("changelog.yaml");
        try {
            Files.writeString(brokenMigration, "CREATE TABLE athens.broken (id INVALID_TYPE);");
            Files.writeString(changelog, customChangelog("invalid-schema", "broken-schema.sql"));
            assertThatThrownBy(() -> start(database, Map.of(
                    "spring.liquibase.change-log", changelog.toUri().toString())))
                    .hasStackTraceContaining("type \"invalid_type\" does not exist");
            try (var connection = connect(database)) {
                assertThat(baselineChangeCount(connection)).isEqualTo(2);
                try (var statement = connection.createStatement();
                     var result = statement.executeQuery("SELECT id FROM athens.persistence_probe")) {
                    assertThat(result.next()).isTrue();
                    assertThat(result.getInt(1)).isEqualTo(1);
                }
            }
        } finally {
            Files.deleteIfExists(brokenMigration);
            Files.deleteIfExists(changelog);
            Files.deleteIfExists(directory);
        }
    }

    @Test
    void schemaValidationRejectsDriftWithoutResettingAccounts() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement()) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            statement.execute("ALTER TABLE athens.accounts DROP COLUMN created_date");
        }
        assertThatThrownBy(() -> start(database, Map.of()))
                .hasStackTraceContaining("Schema validation");
        try (var connection = connect(database); var statement = connection.createStatement();
             var result = statement.executeQuery("SELECT count(*) FROM athens.accounts")) {
            result.next();
            assertThat(result.getInt(1)).isEqualTo(2);
        }
    }

    @Test
    void jpaProjectionsNormalizeEmailAndRetainRolelessAccounts() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database);
             var statement = connection.createStatement()) {
            statement.execute("""
                    DELETE FROM athens.account_role
                    WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'user@athens.test')
                    """);
            AccountService accounts = context.getBean(AccountService.class);
            var user = accounts.loadUserByUsername(" USER@ATHENS.TEST ");
            assertThat(user.email()).isEqualTo("user@athens.test");
            assertThat(user.roles()).isEmpty();
            assertThat(user.username()).isNull();
            statement.execute("""
                    INSERT INTO athens.account_details (account_id, username)
                    SELECT id, 'athena' FROM athens.accounts WHERE email = 'user@athens.test'
                    """);
            var userWithDetails = accounts.loadUserByUsername("user@athens.test");
            assertThat(userWithDetails.username()).isEqualTo("athena");
            assertThat(accounts.findAllSummaries())
                    .filteredOn(summary -> summary.email().equals("user@athens.test"))
                    .singleElement()
                    .satisfies(summary -> {
                        assertThat(summary.role()).isNull();
                        assertThat(summary.username()).isEqualTo("athena");
                    });
            assertThat(user.toString()).doesNotContain(user.passwordHash());
        }
    }

    @Test
    void changedLiquibaseChangelogFailsWithoutReapplyingChanges() throws Exception {
        String database = createDatabase();
        var directory = Path.of("target", "changed-changelog-" + UUID.randomUUID());
        Files.createDirectories(directory);
        var migration = directory.resolve("probe.sql");
        var changelog = directory.resolve("changelog.yaml");
        try {
            Files.writeString(migration, "CREATE TABLE athens.changelog_probe (id INTEGER PRIMARY KEY);");
            Files.writeString(changelog, customChangelog("probe", "probe.sql"));
            try (var context = start(database, Map.of(
                    "spring.liquibase.change-log", changelog.toUri().toString()))) {
                assertThat(readiness(context).statusCode()).isEqualTo(200);
            }

            Files.writeString(migration,
                    "CREATE TABLE athens.changelog_probe (id INTEGER PRIMARY KEY, value TEXT);");
            assertThatThrownBy(() -> start(database, Map.of(
                    "spring.liquibase.change-log", changelog.toUri().toString())))
                    .hasStackTraceContaining("Validation Failed");
            try (var connection = connect(database); var statement = connection.createStatement()) {
                try (var changes = statement.executeQuery(
                        "SELECT count(*) FROM public.databasechangelog WHERE id = 'probe'")) {
                    assertThat(changes.next()).isTrue();
                    assertThat(changes.getInt(1)).isEqualTo(1);
                }
                var result = statement.executeQuery("""
                        SELECT count(*) FROM information_schema.columns
                        WHERE table_schema = 'athens' AND table_name = 'changelog_probe'
                        """);
                result.next();
                assertThat(result.getInt(1)).isEqualTo(1);
            }
        } finally {
            Files.deleteIfExists(migration);
            Files.deleteIfExists(changelog);
            Files.deleteIfExists(directory);
        }
    }

    @Test
    void lobbiesRequireAuthenticationAndAnExplicitValidMode() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of())) {
            int port = port(context);
            assertThat(get(client(), port, "/api/lobbies").statusCode()).isEqualTo(401);
            assertThat(send(client(), request("http", port, "/api/lobbies")
                    .method("HEAD", HttpRequest.BodyPublishers.noBody()).build()).statusCode()).isEqualTo(401);

            var user = client();
            var csrf = csrf(user, port);
            assertThat(login(user, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf)).statusCode())
                    .isEqualTo(200);
            assertThat(get(user, port, "/api/lobbies").statusCode()).isEqualTo(400);
            assertThat(get(user, port, "/api/lobbies?mode=").statusCode()).isEqualTo(400);
            assertThat(get(user, port, "/api/lobbies?mode=invalid").statusCode()).isEqualTo(400);
            assertThat(get(user, port, "/api/lobbies?mode=city").body())
                    .contains("Sample: City - Waiting", "Sample: City - Playing");
            assertThat(get(user, port, "/api/lobbies?mode=museum").body())
                    .contains("Sample: Museum - Waiting");
            try (var connection = connect(database); var statement = connection.createStatement()) {
                statement.execute("DROP TABLE athens.lobbies CASCADE");
            }
            var databaseFailure = get(user, port, "/api/lobbies?mode=city");
            assertThat(databaseFailure.statusCode()).isEqualTo(500);
            assertThat(databaseFailure.body()).isNotEqualTo("[]");
        }
    }

    @Test
    void lobbiesReturnOnlyCurrentMembershipsWithSafeModeSpecificSummaries() throws Exception {
        String database = createDatabase();
        long userCity;
        long sharedCity;
        long adminCity;
        long inactiveCity;
        long userMuseum;
        long newestCity;
        long userId;
        long adminId;
        try (var connection = connect(database); var context = start(database, Map.of(
                "spring.jpa.properties.hibernate.generate_statistics", true))) {
            try (var statement = connection.createStatement()) {
                statement.execute("DELETE FROM athens.lobbies WHERE title LIKE 'Sample:%'");
            }
            {
                userId = accountId(connection, "user@athens.test");
                adminId = accountId(connection, "admin@athens.test");
                userCity = insertLobby(connection, "CITY", "City Route", "PLAYING", 2,
                        OffsetDateTime.parse("2026-01-03T00:00:00Z"));
                sharedCity = insertLobby(connection, "CITY", "City Hall", "WAITING", 2,
                        OffsetDateTime.parse("2026-01-03T00:00:00Z"));
                adminCity = insertLobby(connection, "CITY", "Admin Only", "WAITING", 2,
                        OffsetDateTime.parse("2026-01-04T00:00:00Z"));
                inactiveCity = insertLobby(connection, "CITY", "Inactive", "WAITING", 2,
                        OffsetDateTime.parse("2026-01-05T00:00:00Z"));
                userMuseum = insertLobby(connection, "MUSEUM", "Museum Preview", "WAITING", 2,
                        OffsetDateTime.parse("2026-01-06T00:00:00Z"));
                newestCity = insertLobby(connection, "CITY", "Newest City", "WAITING", 2,
                        OffsetDateTime.parse("2026-01-04T00:00:00Z"));
                insertMembership(connection, userCity, userId, "CITY", true, false);
                insertMembership(connection, userCity, adminId, "CITY", true, true);
                insertMembership(connection, sharedCity, userId, "CITY", true, true);
                insertMembership(connection, sharedCity, adminId, "CITY", true, false);
                insertMembership(connection, adminCity, adminId, "CITY", true, true);
                insertMembership(connection, inactiveCity, userId, "CITY", false, false);
                insertMembership(connection, inactiveCity, adminId, "CITY", true, true);
                insertMembership(connection, userMuseum, userId, "MUSEUM", true, true);
                insertMembership(connection, newestCity, userId, "CITY", true, true);
            }

            int port = port(context);
            var user = client();
            assertThat(login(user, port, "user@athens.test", DEMO_USER_PASSWORD,
                    csrfToken(csrf(user, port))).statusCode()).isEqualTo(200);
            String expectedUserCity = "[{\"id\":" + newestCity
                    + ",\"title\":\"Newest City\",\"status\":\"waiting\",\"playerCount\":1,\"capacity\":2,\"isGameMaster\":true},"
                    + "{\"id\":" + userCity
                    + ",\"title\":\"City Route\",\"status\":\"inRoute\",\"playerCount\":2,\"capacity\":2,\"isGameMaster\":false},"
                    + "{\"id\":" + sharedCity
                    + ",\"title\":\"City Hall\",\"status\":\"waiting\",\"playerCount\":2,\"capacity\":2,\"isGameMaster\":true}]";
            var statistics = context.getBean(EntityManagerFactory.class).unwrap(SessionFactory.class).getStatistics();
            statistics.clear();
            var city = get(user, port, "/api/lobbies?mode=city&accountId=" + adminId);
            assertThat(city.statusCode()).isEqualTo(200);
            assertThat(city.body()).isEqualTo(expectedUserCity);
            assertThat(statistics.getPrepareStatementCount()).isEqualTo(1);
            assertThat(get(user, port, "/api/lobbies?mode=museum").body())
                    .isEqualTo("[{\"id\":" + userMuseum
                            + ",\"title\":\"Museum Preview\",\"status\":\"waiting\",\"playerCount\":1,\"capacity\":2,\"isGameMaster\":true}]");

            var admin = client();
            assertThat(login(admin, port, "admin@athens.test", DEMO_ADMIN_PASSWORD,
                    csrfToken(csrf(admin, port))).statusCode()).isEqualTo(200);
            var adminLobbies = get(admin, port, "/api/lobbies?mode=city");
            assertThat(adminLobbies.body()).contains("\"id\":" + adminCity, "Admin Only", "City Route", "City Hall", "Inactive")
                    .doesNotContain("Newest City", "passwordHash", "invitationCode");
            assertThat(adminLobbies.body().indexOf("\"id\":" + adminCity))
                    .isLessThan(adminLobbies.body().indexOf("\"id\":" + userCity));
            assertThat(adminLobbies.body().indexOf("\"id\":" + userCity))
                    .isLessThan(adminLobbies.body().indexOf("\"id\":" + sharedCity));
        }
    }

    @Test
    void lobbyConstraintsAllowMultipleCityMembershipsButRejectDuplicateCurrentMuseumMemberships()
            throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            try (var statement = connection.createStatement()) {
                statement.execute("DELETE FROM athens.lobbies WHERE title LIKE 'Sample:%'");
            }
            long userId = accountId(connection, "user@athens.test");
            long firstCity = insertLobby(connection, "CITY", "City One", "WAITING", 2, OffsetDateTime.now());
            long secondCity = insertLobby(connection, "CITY", "City Two", "WAITING", 2, OffsetDateTime.now());
            long firstMuseum = insertLobby(connection, "MUSEUM", "Museum One", "WAITING", 2, OffsetDateTime.now());
            long secondMuseum = insertLobby(connection, "MUSEUM", "Museum Two", "WAITING", 2, OffsetDateTime.now());
            long thirdMuseum = insertLobby(connection, "MUSEUM", "Museum Three", "WAITING", 2, OffsetDateTime.now());
            long fourthMuseum = insertLobby(connection, "MUSEUM", "Museum Four", "WAITING", 2, OffsetDateTime.now());
            insertMembership(connection, firstCity, userId, "CITY", true, true);
            insertMembership(connection, secondCity, userId, "CITY", true, false);
            insertMembership(connection, firstMuseum, userId, "MUSEUM", true, true);
            insertMembership(connection, secondMuseum, userId, "MUSEUM", false, false);
            insertMembership(connection, thirdMuseum, userId, "MUSEUM", false, false);
            assertThatThrownBy(() -> insertMembership(connection, fourthMuseum, userId, "MUSEUM", true, false))
                    .hasMessageContaining("lobby_account_one_current_museum");

            long adminId = accountId(connection, "admin@athens.test");
            assertThatThrownBy(() -> insertMembership(connection, firstCity, adminId, "MUSEUM", true, false))
                    .hasMessageContaining("lobby_account_lobby_mode_fk");
            assertThatThrownBy(() -> insertMembership(connection, secondCity, adminId, "CITY", false, true))
                    .hasMessageContaining("lobby_account_active_game_master");
            assertThatThrownBy(() -> insertMembership(connection, firstCity,
                    adminId, "CITY", true, true))
                    .hasMessageContaining("lobby_account_one_game_master");
        }
    }

    @Test
    void lobbyFixturesAreOptInAndPreserveExistingProgressOnRestart() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of())) {
            assertThat(countRows("athens.lobbies", database)).isEqualTo(4);
        }
        try (var context = start(database, Map.of(), "local")) {
            assertThat(countRows("athens.lobbies", database)).isEqualTo(4);
        }
        String fixtureOnlyDatabase = createDatabase();
        try (var context = start(fixtureOnlyDatabase, Map.of(), "lobby-fixtures")) {
            assertThat(countRows("athens.lobbies", fixtureOnlyDatabase)).isEqualTo(4);
        }
        try (var context = start(database, Map.of(), "local", "lobby-fixtures")) {
            assertThat(countRows("athens.lobbies", database)).isEqualTo(7);
            assertThat(countRows("athens.lobby_account", database)).isEqualTo(8);
            try (var connection = connect(database); var statement = connection.createStatement()) {
                try (var result = statement.executeQuery(
                        "SELECT count(*) FROM athens.lobbies "
                                + "JOIN athens.lobby_statuses ON lobby_statuses.id = lobbies.status_id "
                                + "WHERE lobby_statuses.name = 'WAITING'")) {
                    result.next();
                    assertThat(result.getInt(1)).isEqualTo(5);
                }
                try (var result = statement.executeQuery("""
                        SELECT count(*) FILTER (WHERE game_modes.name = 'CITY') AS city,
                               count(*) FILTER (WHERE game_modes.name = 'MUSEUM') AS museum
                        FROM athens.lobby_account
                        JOIN athens.game_modes ON game_modes.id = lobby_account.mode_id
                        WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'user@athens.test')
                          AND lobby_account.active
                        """)) {
                    result.next();
                    assertThat(result.getInt("city")).isEqualTo(4);
                    assertThat(result.getInt("museum")).isEqualTo(1);
                }
                statement.execute("""
                        UPDATE athens.lobbies
                        SET capacity = 7,
                            status_id = (SELECT id FROM athens.lobby_statuses WHERE name = 'PLAYING')
                        WHERE lobbies.title = 'Fixture: City - Shared Play'
                        """);
                statement.execute("""
                        UPDATE athens.lobby_account
                        SET active = FALSE
                        WHERE lobby_id = (SELECT id FROM athens.lobbies WHERE title = 'Fixture: City - Shared Play')
                          AND account_id = (SELECT id FROM athens.accounts WHERE email = 'admin@athens.test')
                        """);
            }
        }
        try (var context = start(database, Map.of(), "local", "lobby-fixtures")) {
            assertThat(countRows("athens.lobbies", database)).isEqualTo(7);
            try (var connection = connect(database); var statement = connection.createStatement();
                 var result = statement.executeQuery("""
                         SELECT capacity, lobby_statuses.name AS status FROM athens.lobbies
                         JOIN athens.lobby_statuses ON lobby_statuses.id = lobbies.status_id
                         WHERE lobbies.title = 'Fixture: City - Shared Play'
                         """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt("capacity")).isEqualTo(7);
                assertThat(result.getString("status")).isEqualTo("PLAYING");
            }
            try (var connection = connect(database); var statement = connection.createStatement();
                 var result = statement.executeQuery("""
                         SELECT active FROM athens.lobby_account
                         WHERE lobby_id = (SELECT id FROM athens.lobbies WHERE title = 'Fixture: City - Shared Play')
                           AND account_id = (SELECT id FROM athens.accounts WHERE email = 'admin@athens.test')
                         """)) {
                assertThat(result.next()).isTrue();
                assertThat(result.getBoolean("active")).isFalse();
            }
        }
        for (String productionProfile : List.of("prod", "production")) {
            String productionDatabase = createDatabase();
            try (var context = start(
                    productionDatabase, Map.of(), "local", "lobby-fixtures", productionProfile)) {
                assertThat(countRows("athens.lobbies", productionDatabase)).isEqualTo(4);
            }
        }
    }

    @Test
    void lobbyFixturesSkipMuseumWhenDefaultAccountAlreadyHasCurrentMembership() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of(), "local", "lobby-fixtures");
             var connection = connect(database); var statement = connection.createStatement()) {
            assertThat(countRows("athens.lobbies", database)).isEqualTo(7);
            try (var result = statement.executeQuery("""
                    SELECT count(*) FROM athens.lobbies
                    WHERE title = 'Fixture: Museum - Shared Preview'
                    """)) {
                result.next();
                assertThat(result.getInt(1)).isZero();
            }
        }
    }

    @Test
    void demoRolesArePersistedAndRerunsDoNotChangeExistingRoles() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement()) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            try (var result = statement.executeQuery(
                    "SELECT email, roles.name AS role FROM athens.accounts "
                            + "JOIN athens.account_role ON account_role.account_id = accounts.id "
                            + "JOIN athens.roles ON roles.id = account_role.role_id "
                            + "ORDER BY email")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getString("email")).isEqualTo("admin@athens.test");
                assertThat(result.getString("role")).isEqualTo("ADMIN");
                assertThat(result.next()).isTrue();
                assertThat(result.getString("email")).isEqualTo("user@athens.test");
                assertThat(result.getString("role")).isEqualTo("USER");
                assertThat(result.next()).isFalse();
            }
            statement.executeUpdate("""
                    UPDATE athens.account_role
                    SET role_id = (SELECT id FROM athens.roles WHERE name = 'USER')
                    WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'admin@athens.test')
                    """);
        }
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement();
             var result = statement.executeQuery("""
                     SELECT roles.name AS role FROM athens.accounts
                     JOIN athens.account_role ON account_role.account_id = accounts.id
                     JOIN athens.roles ON roles.id = account_role.role_id
                     WHERE email = 'admin@athens.test'
                     """)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            assertThat(result.next()).isTrue();
            assertThat(result.getString("role")).isEqualTo("USER");
        }
    }

    @Test
    void adminAccountListEnforcesPersistedRolesAndReturnsOnlySafeDetails() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of())) {
            int port = port(context);
            assertThat(get(client(), port, "/api/admin/accounts").statusCode()).isEqualTo(401);
            assertThat(send(client(), request("http", port, "/api/admin/accounts")
                    .method("HEAD", HttpRequest.BodyPublishers.noBody()).build()).statusCode()).isEqualTo(401);

            var userClient = client();
            var userCsrf = csrf(userClient, port);
            assertThat(login(userClient, port, "user@athens.test", DEMO_USER_PASSWORD,
                    csrfToken(userCsrf)).statusCode()).isEqualTo(200);
            assertThat(get(userClient, port, "/api/admin/accounts").statusCode()).isEqualTo(403);
            assertThat(send(userClient, request("http", port, "/api/admin/accounts")
                    .method("HEAD", HttpRequest.BodyPublishers.noBody()).build()).statusCode()).isEqualTo(403);
            assertThat(get(userClient, port, "/api/admin/accounts?role=ADMIN").statusCode()).isEqualTo(403);

            var adminClient = client();
            var adminCsrf = csrf(adminClient, port);
            assertThat(login(adminClient, port, "admin@athens.test", DEMO_ADMIN_PASSWORD,
                    csrfToken(adminCsrf)).statusCode()).isEqualTo(200);
            var response = get(adminClient, port, "/api/admin/accounts");
            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(send(adminClient, request("http", port, "/api/admin/accounts")
                    .method("HEAD", HttpRequest.BodyPublishers.noBody()).build()).statusCode()).isEqualTo(200);
            assertThat(response.body())
                    .contains("admin@athens.test", "user@athens.test", "\"role\":\"ADMIN\"", "\"role\":\"USER\"")
                    .doesNotContain("passwordHash", "password_hash", DEMO_ADMIN_PASSWORD, DEMO_USER_PASSWORD);
        }
    }

    @Test
    void demoAccountsAreHashedIdempotentAndKeepExistingPasswords() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery(
                         "SELECT count(*), bool_and(password_hash LIKE '$2%') FROM athens.accounts")) {
                result.next();
                assertThat(result.getInt(1)).isEqualTo(2);
                assertThat(result.getBoolean(2)).isTrue();
            }
        }
        try (var context = startDemo(database, "replacement-user-password", "replacement-admin-password", Map.of())) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            var client = client();
            int port = port(context);
            var oldPasswordCsrf = csrf(client, port);
            assertThat(login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(oldPasswordCsrf))
                    .statusCode()).isEqualTo(200);
            var oldAdminClient = client();
            var oldAdminCsrf = csrf(oldAdminClient, port);
            assertThat(login(oldAdminClient, port, "admin@athens.test", DEMO_ADMIN_PASSWORD,
                    csrfToken(oldAdminCsrf)).statusCode()).isEqualTo(200);
            var replacementClient = client();
            var replacementCsrf = csrf(replacementClient, port);
            assertThat(login(replacementClient, port, "user@athens.test", "replacement-user-password",
                    csrfToken(replacementCsrf)).statusCode()).isEqualTo(401);
            var replacementAdminClient = client();
            var replacementAdminCsrf = csrf(replacementAdminClient, port);
            assertThat(login(replacementAdminClient, port, "admin@athens.test", "replacement-admin-password",
                    csrfToken(replacementAdminCsrf)).statusCode()).isEqualTo(401);
        }
        try (var connection = connect(database);
             var statement = connection.createStatement();
             var result = statement.executeQuery("SELECT count(*) FROM athens.accounts")) {
            result.next();
            assertThat(result.getInt(1)).isEqualTo(2);
        }
    }

    @Test
    void loginProtectsIdentityAndUsesGenericFailuresForInvalidCredentials() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of())) {
            int port = port(context);
            var client = client();
            var csrf = csrf(client, port);
            String originalCookie = cookieId(csrf.headers().firstValue("Set-Cookie").orElseThrow());
            assertThat(get(client, port, "/api/auth/me").statusCode()).isEqualTo(401);

            var response = login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf));
            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(cookieId(response.headers().firstValue("Set-Cookie").orElseThrow()).equals(originalCookie))
                    .as("Login renews the session identifier").isFalse();
            assertCookieFlags(response, false);

            var identity = get(client, port, "/api/auth/me");
            assertThat(identity.statusCode()).isEqualTo(200);
            assertThat(identity.body().matches(
                    "\\{\"id\":[0-9]+,\"email\":\"user@athens\\.test\",\"username\":null}"))
                    .as("Identity includes a nullable username").isTrue();

            var updatedCsrf = csrf(client, port);
            var unknown = login(client, port, "unknown@athens.test", DEMO_USER_PASSWORD, csrfToken(updatedCsrf));
            var wrongPassword = login(client, port, "user@athens.test", "wrong-password", csrfToken(updatedCsrf));
            var longPassword = login(client, port, "user@athens.test", "x".repeat(73), csrfToken(updatedCsrf));
            var longUtf8Password = login(client, port, "user@athens.test", "€".repeat(25), csrfToken(updatedCsrf));
            var longEmail = login(client, port, "x".repeat(321) + "@example.test", DEMO_USER_PASSWORD,
                    csrfToken(updatedCsrf));
            assertThat(List.of(unknown, wrongPassword, longPassword, longUtf8Password, longEmail))
                    .allSatisfy(failure -> {
                        assertThat(failure.statusCode()).isEqualTo(401);
                        assertThat(failure.body()).isEqualTo(unknown.body());
                    });
        }
    }

    @Test
    void localExpoOriginsCanAcquireCsrfLoginAndLogout() throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of(
                "spring.config.import", "",
                "logging.level.org.springframework.security", "WARN"), "local")) {
            try (var connection = connect(database);
                 var statement = connection.prepareStatement(
                         "UPDATE athens.accounts SET password_hash = ? WHERE email = 'user@athens.test'")) {
                statement.setString(1, context.getBean(PasswordEncoder.class).encode(DEMO_USER_PASSWORD));
                assertThat(statement.executeUpdate()).isEqualTo(1);
            }
            int port = port(context);
            for (String origin : List.of("http://localhost:8081", "http://127.0.0.1:8081")) {
                var client = client();
                var csrf = send(client, request("http", port, "/api/auth/csrf")
                        .header("Origin", origin).GET().build());
                assertThat(csrf.statusCode()).isEqualTo(200);
                assertThat(csrf.headers().firstValue("Access-Control-Allow-Origin")).contains(origin);
                assertThat(csrf.headers().firstValue("Access-Control-Allow-Credentials")).contains("true");
                var login = post(client, port, "/api/auth/login",
                        "email=user%40athens.test&password=" + encode(DEMO_USER_PASSWORD),
                        Map.of("Origin", origin, csrfHeader(csrf), csrfToken(csrf)));
                assertThat(login.statusCode()).isEqualTo(200);
                assertThat(get(client, port, "/api/auth/me").statusCode()).isEqualTo(200);
                var refreshedCsrf = csrf(client, port);
                assertThat(post(client, port, "/api/auth/logout", "",
                        Map.of("Origin", origin)).statusCode()).isEqualTo(403);
                assertThat(post(client, port, "/api/auth/logout", "",
                        Map.of("Origin", origin, csrfHeader(refreshedCsrf), csrfToken(refreshedCsrf)))
                        .statusCode()).isEqualTo(204);
            }
        }
    }

    @Test
    void csrfAndOriginFailuresDoNotInvalidateAnExistingSession() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of())) {
            int port = port(context);
            var client = client();
            var missingCsrfLogin = post(client, port, "/api/auth/login",
                    "email=user%40athens.test&password=" + encode(DEMO_USER_PASSWORD), Map.of());
            assertThat(missingCsrfLogin.statusCode()).isEqualTo(401);
            var csrf = csrf(client, port);
            assertThat(csrf.body()).contains("\"headerName\":\"X-CSRF-TOKEN\"")
                    .contains("\"parameterName\":\"_csrf\"");
            assertThat(login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf)).statusCode())
                    .isEqualTo(200);
            var authenticated = csrf(client, port);
            var missingCsrf = post(client, port, "/api/auth/logout", "", Map.of());
            assertThat(missingCsrf.statusCode()).isEqualTo(403);
            var invalidCsrf = post(client, port, "/api/auth/logout", "",
                    Map.of(csrfHeader(authenticated), "invalid-token"));
            assertThat(invalidCsrf.statusCode()).isEqualTo(403);

            var rejectedOrigin = post(client, port, "/api/auth/logout", "",
                    Map.of("Origin", "https://evil.example", csrfHeader(authenticated), csrfToken(authenticated)));
            assertThat(rejectedOrigin.statusCode()).isEqualTo(403);
            assertThat(get(client, port, "/api/auth/me").statusCode()).isEqualTo(200);

            var allowedOrigin = post(client, port, "/api/auth/logout", "",
                    Map.of("Origin", "http://localhost:8080", csrfHeader(authenticated), csrfToken(authenticated)));
            assertThat(allowedOrigin.statusCode()).isEqualTo(204);
            assertThat(allowedOrigin.headers().firstValue("Access-Control-Allow-Origin"))
                    .contains("http://localhost:8080");
        }
    }

    @Test
    void logoutInvalidatesSessionAndExpiredSessionsAreRejected() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD,
                Map.of("SESSION_TIMEOUT", "5s", "platform.auth.session-timeout", "5s"))) {
            int port = port(context);
            var client = client();
            var csrf = csrf(client, port);
            var login = login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf));
            assertThat(login.statusCode()).isEqualTo(200);
            String cookie = cookieHeader(login.headers().firstValue("Set-Cookie").orElseThrow());
            var freshCsrf = csrf(client, port);
            assertThat(get(client, port, "/api/auth/me").statusCode()).isEqualTo(200);
            var logout = post(client, port, "/api/auth/logout", "",
                    Map.of(csrfHeader(freshCsrf), csrfToken(freshCsrf)));
            assertThat(logout.statusCode()).isEqualTo(204);
            assertThat(getWithCookie(client(), port, "/api/auth/me", cookie).statusCode()).isEqualTo(401);

            var expiringClient = client();
            var expiringCsrf = csrf(expiringClient, port);
            var expiringLogin = login(expiringClient, port, "user@athens.test", DEMO_USER_PASSWORD,
                    csrfToken(expiringCsrf));
            assertThat(expiringLogin.statusCode()).isEqualTo(200);
            assertThat(get(expiringClient, port, "/api/auth/me").statusCode()).isEqualTo(200);
            Thread.sleep(5500);
            assertThat(getWithCookie(client(), port, "/api/auth/me",
                    cookieHeader(expiringLogin.headers().firstValue("Set-Cookie").orElseThrow())).statusCode())
                    .isEqualTo(401);
        }
    }

    @Test
    void jdbcSessionSurvivesBackendRestart() throws Exception {
        String database = createDatabase();
        String cookie;
        int firstPort;
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of())) {
            firstPort = port(context);
            var client = client();
            var csrf = csrf(client, firstPort);
            var login = login(client, firstPort, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf));
            assertThat(login.statusCode()).isEqualTo(200);
            cookie = cookieHeader(login.headers().firstValue("Set-Cookie").orElseThrow());
            assertThat(getWithCookie(client(), firstPort, "/api/auth/me", cookie).statusCode()).isEqualTo(200);
        }
        try (var restarted = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of())) {
            assertThat(getWithCookie(client(), port(restarted), "/api/auth/me", cookie).statusCode()).isEqualTo(200);
        }
    }

    @Test
    void secureCookiesAreIssuedOnlyForHttpsRequests() throws Exception {
        String database = createDatabase();
        var directory = Path.of("target", "https-test-" + UUID.randomUUID());
        Files.createDirectories(directory);
        var keystore = directory.resolve("test.p12");
        String password = UUID.randomUUID().toString();
        var keytool = new ProcessBuilder(
                Path.of(System.getProperty("java.home"), "bin", "keytool").toString(),
                "-genkeypair", "-alias", "test", "-keyalg", "RSA", "-storetype", "PKCS12",
                "-keystore", keystore.toString(), "-storepass", password, "-keypass", password,
                "-dname", "CN=localhost", "-ext", "SAN=ip:127.0.0.1,dns:localhost", "-validity", "1")
                .redirectErrorStream(true).start();
        assertThat(keytool.waitFor()).isZero();

        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of(
                "server.ssl.enabled", true,
                "server.ssl.key-store", "file:" + keystore,
                "server.ssl.key-store-password", password,
                "server.ssl.key-store-type", "PKCS12",
                "server.port", 0))) {
            int port = port(context);
            var client = httpsClient(keystore, password);
            var csrf = csrf(client, port, "https");
            var response = login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf), "https");
            assertThat(response.statusCode()).isEqualTo(200);
            assertCookieFlags(response, true);
        }
        finally {
            Files.deleteIfExists(keystore);
            Files.deleteIfExists(directory);
        }
    }

    @Test
    void invalidOriginAndNonPositiveTimeoutConfigurationFailStartup() throws Exception {
        String database = createDatabase();
        assertThatThrownBy(() -> start(database, Map.of("AUTH_ALLOWED_ORIGINS", "*")))
                .hasStackTraceContaining("AUTH_ALLOWED_ORIGINS");
        assertThatThrownBy(() -> start(database, Map.of("AUTH_ALLOWED_ORIGINS", "http://localhost:8080/path")))
                .hasStackTraceContaining("AUTH_ALLOWED_ORIGINS");
        assertThatThrownBy(() -> start(database, Map.of("SESSION_TIMEOUT", "0s")))
                .hasStackTraceContaining("session-timeout must be positive");
    }

    private String createDatabase() throws Exception {
        String database = "case_" + UUID.randomUUID().toString().replace("-", "");
        try (var connection = connect(POSTGRES.getDatabaseName());
             var statement = connection.createStatement()) {
            statement.execute("CREATE DATABASE " + database);
        }
        return database;
    }

    private String customChangelog(String id, String sqlFile) {
        return """
                databaseChangeLog:
                  - include:
                      file: classpath:db/changelog/db.changelog-master.yaml
                  - changeSet:
                      id: %s
                      author: test
                      changes:
                        - sqlFile:
                            path: %s
                            relativeToChangelogFile: true
                """.formatted(id, sqlFile);
    }

    private Connection connect(String database) throws Exception {
        return DriverManager.getConnection(
                "jdbc:postgresql://%s:%d/%s?connectTimeout=5&socketTimeout=5"
                        .formatted(POSTGRES.getHost(), POSTGRES.getMappedPort(5432), database),
                POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private ConfigurableApplicationContext start(String database, Map<String, Object> overrides) {
        return start(database, overrides, new String[0]);
    }

    private ConfigurableApplicationContext start(
            String database, Map<String, Object> overrides, String... profiles) {
        var properties = new HashMap<String, Object>();
        properties.put("DB_HOST", POSTGRES.getHost());
        properties.put("DB_PORT", POSTGRES.getMappedPort(5432));
        properties.put("DB_NAME", database);
        properties.put("DB_USER", POSTGRES.getUsername());
        properties.put("DB_PASSWORD", POSTGRES.getPassword());
        properties.put("server.port", 0);
        properties.put("spring.main.banner-mode", "off");
        properties.put("logging.level.root", "WARN");
        overrides.forEach((key, value) -> {
            if (value == null) {
                properties.remove(key);
            } else {
                properties.put(key, value);
            }
        });
        var environment = new StandardEnvironment();
        environment.getPropertySources().remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
        environment.getPropertySources().addFirst(new MapPropertySource("integrationTest", properties));
        var application = new SpringApplicationBuilder(PlatformApplication.class);
        if (profiles.length > 0) {
            application.profiles(profiles);
        }
        return application.environment(environment).run();
    }

    private ConfigurableApplicationContext startDemo(
            String database, String userPassword, String adminPassword, Map<String, Object> overrides) {
        return start(database, overrides);
    }

    private HttpClient client() {
        return HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    }

    private HttpClient httpsClient(Path keystore, String password) throws Exception {
        var trustStore = KeyStore.getInstance("PKCS12");
        try (var input = Files.newInputStream(keystore)) {
            trustStore.load(input, password.toCharArray());
        }
        var trust = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        trust.init(trustStore);
        var ssl = SSLContext.getInstance("TLS");
        ssl.init(null, trust.getTrustManagers(), null);
        return HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
                .sslContext(ssl)
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    }

    private HttpResponse<String> csrf(HttpClient client, int port) throws Exception {
        return csrf(client, port, "http");
    }

    private HttpResponse<String> csrf(HttpClient client, int port, String scheme) throws Exception {
        return send(client, request(scheme, port, "/api/auth/csrf").GET().build());
    }

    private HttpResponse<String> login(HttpClient client, int port, String email, String password, String token)
            throws Exception {
        return login(client, port, email, password, token, "http");
    }

    private HttpResponse<String> login(
            HttpClient client, int port, String email, String password, String token, String scheme) throws Exception {
        String body = "email=" + encode(email) + "&password=" + encode(password);
        return send(client, request(scheme, port, "/api/auth/login")
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("X-CSRF-TOKEN", token).POST(HttpRequest.BodyPublishers.ofString(body)).build());
    }

    private HttpResponse<String> get(HttpClient client, int port, String path) throws Exception {
        return send(client, request("http", port, path).GET().build());
    }

    private HttpResponse<String> getWithCookie(HttpClient client, int port, String path, String cookie)
            throws Exception {
        return send(client, request("http", port, path).header("Cookie", cookie).GET().build());
    }

    private HttpResponse<String> post(HttpClient client, int port, String path, String body, Map<String, String> headers)
            throws Exception {
        var request = request("http", port, path).header("Content-Type", "application/x-www-form-urlencoded");
        headers.forEach(request::header);
        return send(client, request.POST(HttpRequest.BodyPublishers.ofString(body)).build());
    }

    private HttpRequest.Builder request(String scheme, int port, String path) {
        return HttpRequest.newBuilder(URI.create(scheme + "://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(10));
    }

    private HttpResponse<String> send(HttpClient client, HttpRequest request) throws Exception {
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private int port(ConfigurableApplicationContext context) {
        return ((WebServerApplicationContext) context).getWebServer().getPort();
    }

    private String csrfToken(HttpResponse<String> response) {
        Matcher matcher = CSRF_TOKEN.matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private String csrfHeader(HttpResponse<String> response) {
        Matcher matcher = CSRF_HEADER.matcher(response.body());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private String cookieId(String setCookie) {
        return setCookie.substring(setCookie.indexOf('=') + 1, setCookie.indexOf(';'));
    }

    private String cookieHeader(String setCookie) {
        return setCookie.substring(0, setCookie.indexOf(';'));
    }

    private void assertCookieFlags(HttpResponse<String> response, boolean secure) {
        var cookie = response.headers().firstValue("Set-Cookie").orElseThrow();
        assertThat(cookie.contains("; HttpOnly")).as("Session cookie is HttpOnly").isTrue();
        assertThat(cookie.contains("; SameSite=Lax")).as("Session cookie is SameSite=Lax").isTrue();
        assertThat(cookie.contains("; Secure")).isEqualTo(secure);
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private HttpResponse<String> readiness(ConfigurableApplicationContext context) throws Exception {
        int port = ((WebServerApplicationContext) context).getWebServer().getPort();
        return http.send(HttpRequest.newBuilder(
                        URI.create("http://127.0.0.1:" + port + "/actuator/health/readiness"))
                .timeout(Duration.ofSeconds(10)).GET().build(), HttpResponse.BodyHandlers.ofString());
    }

    private int baselineChangeCount(Connection connection) throws Exception {
        try (var statement = connection.createStatement();
             var result = statement.executeQuery(
                     "SELECT count(*) FROM public.databasechangelog WHERE id IN ('init-db', 'insert-dummy-db')")) {
            result.next();
            return result.getInt(1);
        }
    }

    private int countRows(String table, String database) throws Exception {
        try (var connection = connect(database);
             var statement = connection.createStatement();
             var result = statement.executeQuery("SELECT count(*) FROM " + table)) {
            result.next();
            return result.getInt(1);
        }
    }

    private long lookupId(Connection connection, String table, String name) throws Exception {
        try (var statement = connection.prepareStatement("SELECT id FROM athens." + table + " WHERE name = ?")) {
            statement.setString(1, name);
            try (var result = statement.executeQuery()) {
                assertThat(result.next()).isTrue();
                return result.getLong(1);
            }
        }
    }

    private long accountId(Connection connection, String email) throws Exception {
        try (var statement = connection.prepareStatement("SELECT id FROM athens.accounts WHERE email = ?")) {
            statement.setString(1, email);
            try (var result = statement.executeQuery()) {
                assertThat(result.next()).isTrue();
                return result.getLong(1);
            }
        }
    }

    private void insertLobbyWithReferenceIds(Connection connection, long modeId, long statusId)
            throws Exception {
        try (var statement = connection.prepareStatement("""
                INSERT INTO athens.lobbies (mode_id, title, status_id, capacity, invitation_token)
                VALUES (?, 'Unknown reference', ?, 2, ?)
                """)) {
            statement.setLong(1, modeId);
            statement.setLong(2, statusId);
            statement.setString(3, UUID.randomUUID().toString().substring(0, 8));
            statement.executeUpdate();
        }
    }

    private long insertLobby(
            Connection connection,
            String mode,
            String title,
            String status,
            int capacity,
            OffsetDateTime createdAt) throws Exception {
        try (var statement = connection.prepareStatement("""
                INSERT INTO athens.lobbies (mode_id, title, status_id, capacity, created_at, invitation_token)
                VALUES ((SELECT id FROM athens.game_modes WHERE name = ?), ?,
                        (SELECT id FROM athens.lobby_statuses WHERE name = ?), ?, ?, ?)
                RETURNING id
                """)) {
            statement.setString(1, mode);
            statement.setString(2, title);
            statement.setString(3, status);
            statement.setInt(4, capacity);
            statement.setObject(5, createdAt);
            statement.setString(6, UUID.randomUUID().toString().substring(0, 8));
            try (var result = statement.executeQuery()) {
                assertThat(result.next()).isTrue();
                return result.getLong(1);
            }
        }
    }

    private void insertMembership(
            Connection connection, long lobbyId, long accountId, String mode, boolean active, boolean gameMaster)
            throws Exception {
        try (var statement = connection.prepareStatement("""
                INSERT INTO athens.lobby_account
                (lobby_id, account_id, mode_id, active, is_game_master, ready, team_number)
                VALUES (?, ?, (SELECT id FROM athens.game_modes WHERE name = ?), ?, ?, ?, ?)
                """)) {
            statement.setLong(1, lobbyId);
            statement.setLong(2, accountId);
            statement.setString(3, mode);
            statement.setBoolean(4, active);
            statement.setBoolean(5, gameMaster);
            statement.setBoolean(6, "MUSEUM".equals(mode));
            statement.setInt(7, "MUSEUM".equals(mode) && !gameMaster ? 2 : 1);
            statement.executeUpdate();
        }
    }

}
