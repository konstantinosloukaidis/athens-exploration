package com.athensgame.platform;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.StandardEnvironment;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

@Testcontainers
class PlatformIntegrationTest {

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
            assertThat(migrationCount(connection)).isEqualTo(1);
            try (var statement = connection.createStatement()) {
                var tables = statement.executeQuery(
                        "SELECT count(*) FROM pg_tables WHERE schemaname = 'athens'");
                tables.next();
                assertThat(tables.getInt(1)).isZero();
                statement.execute("CREATE TABLE athens.persistence_probe (id INTEGER PRIMARY KEY)");
                statement.execute("INSERT INTO athens.persistence_probe VALUES (1)");
            }
            System.out.println("Verified database runtime: "
                    + connection.getMetaData().getDatabaseProductVersion());
        }
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            assertThat(migrationCount(connection)).isEqualTo(1);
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
    void invalidMigrationFailsStartupAndPreservesPriorData(@TempDir Path directory) throws Exception {
        String database = createDatabase();
        try (var context = start(database, Map.of()); var connection = connect(database)) {
            assertThat(readiness(context).statusCode()).isEqualTo(200);
            try (var statement = connection.createStatement()) {
                statement.execute("CREATE TABLE athens.persistence_probe (id INTEGER PRIMARY KEY)");
                statement.execute("INSERT INTO athens.persistence_probe VALUES (1)");
            }
        }
        Files.writeString(directory.resolve("V2__broken.sql"),
                "CREATE TABLE athens.broken (id INVALID_TYPE);");
        assertThatThrownBy(() -> start(database, Map.of(
                "spring.flyway.locations", "classpath:db/migration,filesystem:" + directory)))
                .hasStackTraceContaining("V2__broken.sql");
        try (var connection = connect(database)) {
            assertThat(migrationCount(connection)).isEqualTo(1);
            try (var statement = connection.createStatement();
                 var result = statement.executeQuery("SELECT id FROM athens.persistence_probe")) {
                assertThat(result.next()).isTrue();
                assertThat(result.getInt(1)).isEqualTo(1);
            }
        }
    }

    private String createDatabase() throws Exception {
        String database = "case_" + UUID.randomUUID().toString().replace("-", "");
        try (var connection = connect(POSTGRES.getDatabaseName());
             var statement = connection.createStatement()) {
            statement.execute("CREATE DATABASE " + database);
        }
        return database;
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
        return new SpringApplicationBuilder(PlatformApplication.class)
                .environment(environment).properties(properties).run();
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
                     "SELECT count(*) FROM public.flyway_schema_history WHERE version = '1' AND success")) {
            result.next();
            return result.getInt(1);
        }
    }
}
