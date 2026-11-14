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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.CRC32;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManagerFactory;

import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.services.AccountService;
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
            assertThat(migrationCount(connection)).isEqualTo(6);
            try (var statement = connection.createStatement()) {
                var legacyHistory = statement.executeQuery(
                        "SELECT to_regclass('public.flyway_schema_history')");
                legacyHistory.next();
                assertThat(legacyHistory.getString(1)).isNull();
                var tables = statement.executeQuery(
                        "SELECT count(*) FROM pg_tables WHERE schemaname = 'athens'");
                tables.next();
                assertThat(tables.getInt(1)).isEqualTo(4);
                var indexes = statement.executeQuery("""
                        SELECT count(*) FROM pg_indexes
                        WHERE schemaname = 'athens'
                          AND tablename IN ('spring_session', 'spring_session_attributes')
                        """);
                indexes.next();
                assertThat(indexes.getInt(1)).isEqualTo(6);
                statement.execute("CREATE TABLE athens.persistence_probe (id INTEGER PRIMARY KEY)");
                statement.execute("INSERT INTO athens.persistence_probe VALUES (1)");
            }
            System.out.println("Verified database runtime: "
                    + connection.getMetaData().getDatabaseProductVersion());
        }
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            assertThat(migrationCount(connection)).isEqualTo(6);
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery("SELECT id FROM athens.persistence_probe")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(1);
            }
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
        var brokenMigration = directory.resolve("V7__broken.sql");
        var changelog = directory.resolve("changelog.yaml");
        try {
            Files.writeString(brokenMigration, "CREATE TABLE athens.broken (id INVALID_TYPE);");
            Files.writeString(changelog, customChangelog("V7", "V7__broken.sql"));
            assertThatThrownBy(() -> start(database, Map.of(
                    "spring.liquibase.change-log", changelog.toUri().toString())))
                    .hasStackTraceContaining("type \"invalid_type\" does not exist");
            try (var connection = connect(database)) {
                assertThat(migrationCount(connection)).isEqualTo(6);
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
    void adoptsFlywayHistoryWithoutReexecutingAndPreservesAuthenticatedSession() throws Exception {
        String database = createDatabase();
        createLegacyFlywayDatabase(database, 6);
        String legacyPassword = "legacy-" + UUID.randomUUID();
        String legacyHash;
        String cookie;
        try (var context = start(database, Map.of("spring.liquibase.enabled", false));
             var connection = connect(database)) {
            legacyHash = context.getBean(PasswordEncoder.class).encode(legacyPassword);
            try (var statement = connection.prepareStatement(
                    "UPDATE athens.accounts SET password_hash = ? WHERE email = 'user@athens.test'")) {
                statement.setString(1, legacyHash);
                assertThat(statement.executeUpdate()).isEqualTo(1);
            }
            try (var statement = connection.createStatement()) {
                statement.executeUpdate("""
                        UPDATE athens.account_roles SET role = 'USER'
                        WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'admin@athens.test')
                        """);
            }
            var client = client();
            int port = port(context);
            var csrf = csrf(client, port);
            var login = login(client, port, "user@athens.test", legacyPassword, csrfToken(csrf));
            assertThat(login.statusCode()).isEqualTo(200);
            cookie = cookieHeader(login.headers().firstValue("Set-Cookie").orElseThrow());
        }

        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(migrationCount(connection)).isEqualTo(6);
            assertThat(legacyMigrationCount(connection)).isEqualTo(6);
            assertThat(getWithCookie(client(), port(context), "/api/auth/me", cookie).statusCode()).isEqualTo(200);
            var accounts = context.getBean(AccountService.class);
            assertThat(accounts.loadUserByUsername("user@athens.test").passwordHash().equals(legacyHash)).isTrue();
            assertThat(accounts.loadUserByUsername("admin@athens.test").roles()).containsExactly("USER");
            var freshClient = client();
            var csrf = csrf(freshClient, port(context));
            assertThat(login(freshClient, port(context), "user@athens.test", legacyPassword, csrfToken(csrf))
                    .statusCode()).isEqualTo(200);
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery("""
                         SELECT count(*) FROM public.databasechangelog
                         WHERE id IN ('V1', 'V2', 'V3', 'V4', 'V5', 'V6') AND exectype = 'MARK_RAN'
                         """)) {
                result.next();
                assertThat(result.getInt(1)).isEqualTo(6);
            }
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery("SELECT count(*) FROM athens.accounts")) {
                result.next();
                assertThat(result.getInt(1)).isEqualTo(2);
            }
        }
    }

    @Test
    void rejectsCorruptedFlywayHistoryWithoutChangingIt() throws Exception {
        String database = createDatabase();
        try (var connection = connect(database); var statement = connection.createStatement()) {
            createFlywayHistoryTable(statement);
            statement.execute("""
                    INSERT INTO public.flyway_schema_history
                    (installed_rank, version, description, type, script, checksum, installed_by,
                     execution_time, success)
                    VALUES (1, '1', 'initialize platform schema', 'SQL',
                            'V1__initialize_platform_schema.sql', 1, 'athens', 0, TRUE)
                    """);
        }
        assertThatThrownBy(() -> start(database, Map.of()))
                .hasStackTraceContaining("Legacy Flyway history validation failed");
        try (var connection = connect(database); var statement = connection.createStatement();
             var result = statement.executeQuery("SELECT checksum FROM public.flyway_schema_history")) {
            assertThat(result.next()).isTrue();
            assertThat(result.getInt(1)).isEqualTo(1);
        }
    }

    @Test
    void schemaValidationRejectsDriftWithoutResettingAccounts() throws Exception {
        String database = createDatabase();
        createLegacyFlywayDatabase(database, 6);
        try (var connection = connect(database); var statement = connection.createStatement()) {
            statement.execute("ALTER TABLE athens.accounts DROP COLUMN created_at");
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
                    DELETE FROM athens.account_roles
                    WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'user@athens.test')
                    """);
            AccountService accounts = context.getBean(AccountService.class);
            var user = accounts.loadUserByUsername(" USER@ATHENS.TEST ");
            assertThat(user.email()).isEqualTo("user@athens.test");
            assertThat(user.roles()).isEmpty();
            assertThat(accounts.findAllSummaries())
                    .filteredOn(summary -> summary.email().equals("user@athens.test"))
                    .extracting(AccountSummary::role)
                    .containsExactly((String) null);
            assertThat(user.toString()).doesNotContain(user.passwordHash());
        }
    }

    @Test
    void changedLiquibaseChangelogFailsWithoutReapplyingChanges() throws Exception {
        String database = createDatabase();
        var directory = Path.of("target", "changed-changelog-" + UUID.randomUUID());
        Files.createDirectories(directory);
        var migration = directory.resolve("V7__probe.sql");
        var changelog = directory.resolve("changelog.yaml");
        try {
            Files.writeString(migration, "CREATE TABLE athens.changelog_probe (id INTEGER PRIMARY KEY);");
            Files.writeString(changelog, customChangelog("V7", "V7__probe.sql"));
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
                assertThat(migrationCount(connection)).isEqualTo(6);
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
    void demoRolesArePersistedAndRerunsDoNotChangeExistingRoles() throws Exception {
        String database = createDatabase();
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement()) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            try (var result = statement.executeQuery(
                    "SELECT email, role FROM athens.accounts "
                            + "JOIN athens.account_roles ON account_roles.account_id = accounts.id "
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
                    UPDATE athens.account_roles
                    SET role = 'USER'
                    WHERE account_id = (SELECT id FROM athens.accounts WHERE email = 'admin@athens.test')
                    """);
        }
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement();
             var result = statement.executeQuery("""
                     SELECT role FROM athens.accounts
                     JOIN athens.account_roles ON account_roles.account_id = accounts.id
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
            assertThat(identity.body().matches("\\{\"id\":\"[0-9a-f-]+\",\"email\":\"user@athens\\.test\"}"))
                    .as("Identity exposes only account id and email").isTrue();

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
    void packageRefactorExpiresExistingSessionsWithoutResettingAccounts() throws Exception {
        String database = createDatabase();
        createLegacyFlywayDatabase(database, 4);
        try (var connection = connect(database); var statement = connection.createStatement()) {
            statement.executeUpdate("""
                    INSERT INTO athens.accounts (id, email, password_hash)
                    VALUES ('00000000-0000-0000-0000-000000000101', 'user@athens.test',
                            '$2a$10$7y0iEj2YFH5cKnx20u81Y.CU2UEH/5E9IokoGDccRWX.PrzxKuKE6')
                    """);
            statement.executeUpdate("""
                    INSERT INTO athens.account_roles (account_id, role)
                    SELECT id, 'USER' FROM athens.accounts WHERE email = 'user@athens.test'
                    """);
        }
        String cookie;
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD,
                Map.of("spring.liquibase.enabled", false))) {
            var client = client();
            int port = port(context);
            var csrf = csrf(client, port);
            var login = login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf));
            assertThat(login.statusCode()).isEqualTo(200);
            cookie = cookieHeader(login.headers().firstValue("Set-Cookie").orElseThrow());
            assertThat(get(client, port, "/api/auth/me").statusCode()).isEqualTo(200);
        }
        try (var context = startDemo(database, DEMO_USER_PASSWORD, DEMO_ADMIN_PASSWORD, Map.of());
             var connection = connect(database);
             var statement = connection.createStatement();
             var accounts = statement.executeQuery("SELECT count(*) FROM athens.accounts")) {
            int port = port(context);
            assertThat(getWithCookie(client(), port, "/api/auth/me", cookie).statusCode()).isEqualTo(401);
            accounts.next();
            assertThat(accounts.getInt(1)).isEqualTo(2);
            var client = client();
            var csrf = csrf(client, port);
            assertThat(login(client, port, "user@athens.test", DEMO_USER_PASSWORD, csrfToken(csrf))
                    .statusCode()).isEqualTo(200);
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

    private void createLegacyFlywayDatabase(String database, int appliedThrough) throws Exception {
        List<String> scripts = List.of(
                "V1__initialize_platform_schema.sql",
                "V2__create_accounts.sql",
                "V3__create_http_sessions.sql",
                "V4__persist_account_roles.sql",
                "V5__expire_sessions_after_package_refactor.sql",
                "V6__seed_default_accounts.sql");
        try (var connection = connect(database); var statement = connection.createStatement()) {
            createFlywayHistoryTable(statement);
            for (int i = 0; i < appliedThrough; i++) {
                String script = scripts.get(i);
                String sql = Files.readString(Path.of("src/main/resources/db/migration", script));
                for (String command : sql.replaceAll("(?m)^\\s*--.*$", "").split(";")) {
                    if (!command.isBlank()) {
                        statement.execute(command);
                    }
                }
                try (var insert = connection.prepareStatement("""
                        INSERT INTO public.flyway_schema_history
                        (installed_rank, version, description, type, script, checksum, installed_by,
                         execution_time, success)
                        VALUES (?, ?, ?, 'SQL', ?, ?, ?, 0, TRUE)
                        """)) {
                    insert.setInt(1, i + 1);
                    insert.setString(2, script.substring(1, script.indexOf("__")));
                    insert.setString(3, script.substring(script.indexOf("__") + 2, script.length() - 4)
                            .replace('_', ' '));
                    insert.setString(4, script);
                    insert.setInt(5, flywayChecksum(sql));
                    insert.setString(6, POSTGRES.getUsername());
                    insert.executeUpdate();
                }
            }
        }
    }

    private void createFlywayHistoryTable(java.sql.Statement statement) throws Exception {
        statement.execute("""
                CREATE TABLE public.flyway_schema_history (
                    installed_rank INTEGER PRIMARY KEY,
                    version VARCHAR(50),
                    description VARCHAR(200) NOT NULL,
                    type VARCHAR(20) NOT NULL,
                    script VARCHAR(1000) NOT NULL,
                    checksum INTEGER,
                    installed_by VARCHAR(100) NOT NULL,
                    installed_on TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    execution_time INTEGER NOT NULL,
                    success BOOLEAN NOT NULL
                )
                """);
    }

    private int flywayChecksum(String sql) {
        var checksum = new CRC32();
        sql.lines().forEach(line -> checksum.update(line.getBytes(StandardCharsets.UTF_8)));
        return (int) checksum.getValue();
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
        return new SpringApplicationBuilder(PlatformApplication.class)
                .environment(environment).run();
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

    private int migrationCount(Connection connection) throws Exception {
        try (var statement = connection.createStatement();
             var result = statement.executeQuery(
                     "SELECT count(*) FROM public.databasechangelog WHERE id IN ('V1', 'V2', 'V3', 'V4', 'V5', 'V6')")) {
            result.next();
            return result.getInt(1);
        }
    }

    private int legacyMigrationCount(Connection connection) throws Exception {
        try (var statement = connection.createStatement();
             var result = statement.executeQuery(
                     "SELECT count(*) FROM public.flyway_schema_history WHERE success")) {
            result.next();
            return result.getInt(1);
        }
    }
}
