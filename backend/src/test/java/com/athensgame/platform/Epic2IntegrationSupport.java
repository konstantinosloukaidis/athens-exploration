package com.athensgame.platform;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.time.Duration;
import java.util.HashMap;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
abstract class Epic2IntegrationSupport {

    private static final Pattern TOKEN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern ID = Pattern.compile("\"id\"\\s*:\\s*(\\d+)\\b");

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18.7")
            .withDatabaseName("epic2_test")
            .withUsername("athens")
            .withPassword(UUID.randomUUID().toString());

    protected String createDatabase() throws Exception {
        String database = "case_" + UUID.randomUUID().toString().replace("-", "");
        try (var connection = connect(POSTGRES.getDatabaseName());
             var statement = connection.createStatement()) {
            statement.execute("CREATE DATABASE " + database);
        }
        return database;
    }

    protected long idByTitle(String database, String table, String title) throws Exception {
        try (var connection = connect(database);
             var statement = connection.prepareStatement("SELECT id FROM athens." + table + " WHERE title = ?")) {
            statement.setString(1, title);
            try (var result = statement.executeQuery()) {
                if (!result.next()) {
                    throw new IllegalStateException("No " + table + " row titled " + title);
                }
                return result.getLong(1);
            }
        }
    }

    protected Connection connect(String database) throws Exception {
        return DriverManager.getConnection(
                "jdbc:postgresql://%s:%d/%s?connectTimeout=5&socketTimeout=5"
                        .formatted(POSTGRES.getHost(), POSTGRES.getMappedPort(5432), database),
                POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    protected ConfigurableApplicationContext start(String database, String... profiles) {
        var properties = new HashMap<String, Object>();
        properties.put("DB_HOST", POSTGRES.getHost());
        properties.put("DB_PORT", POSTGRES.getMappedPort(5432));
        properties.put("DB_NAME", database);
        properties.put("DB_USER", POSTGRES.getUsername());
        properties.put("DB_PASSWORD", POSTGRES.getPassword());
        properties.put("server.port", 0);
        properties.put("spring.main.banner-mode", "off");
        properties.put("logging.level.root", "WARN");
        var environment = new StandardEnvironment();
        environment.getPropertySources().remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
        environment.getPropertySources().addFirst(new MapPropertySource("epic2Test", properties));
        return new SpringApplicationBuilder(PlatformApplication.class)
                .profiles(profiles).environment(environment).run();
    }

    protected PlayerClient login(ConfigurableApplicationContext context, String email) throws Exception {
        String password = switch (email) {
            case "user@athens.test" -> "user-demo-password";
            case "admin@athens.test" -> "admin-demo-password";
            default -> throw new IllegalArgumentException("Provide an explicit password for additional test accounts");
        };
        return login(context, email, password);
    }

    protected PlayerClient login(ConfigurableApplicationContext context, String email, String password)
            throws Exception {
        int port = port(context);
        var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
        String token = csrf(client, port);
        String form = "email=" + URLEncoder.encode(email, StandardCharsets.UTF_8)
                + "&password=" + URLEncoder.encode(password, StandardCharsets.UTF_8);
        var response = client.send(request(port, "/api/auth/login")
                        .header("Content-Type", "application/x-www-form-urlencoded")
                        .header("X-CSRF-TOKEN", token)
                        .POST(HttpRequest.BodyPublishers.ofString(form)).build(),
                HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new IllegalStateException("Test login failed with HTTP " + response.statusCode());
        }
        return new PlayerClient(client, port, csrf(client, port));
    }

    protected HttpResponse<String> anonymousGet(ConfigurableApplicationContext context, String path)
            throws Exception {
        return HttpClient.newHttpClient().send(request(port(context), path).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }

    protected long responseId(HttpResponse<String> response) {
        var matcher = ID.matcher(response.body());
        if (!matcher.find()) {
            throw new IllegalStateException("Expected an ID in HTTP " + response.statusCode() + " response");
        }
        return Long.parseLong(matcher.group(1));
    }

    private static int port(ConfigurableApplicationContext context) {
        return ((WebServerApplicationContext) context).getWebServer().getPort();
    }

    private static HttpRequest.Builder request(int port, String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
                .timeout(Duration.ofSeconds(10));
    }

    private static String csrf(HttpClient client, int port) throws Exception {
        var response = client.send(request(port, "/api/auth/csrf").GET().build(),
                HttpResponse.BodyHandlers.ofString());
        var matcher = TOKEN.matcher(response.body());
        if (response.statusCode() != 200 || !matcher.find()) {
            throw new IllegalStateException("Could not obtain test CSRF token: HTTP " + response.statusCode());
        }
        return matcher.group(1);
    }

    protected record PlayerClient(HttpClient client, int port, String csrfToken) {

        public HttpResponse<String> get(String path) throws Exception {
            return client.send(request(port, path).GET().build(), HttpResponse.BodyHandlers.ofString());
        }

        public HttpResponse<String> post(String path, String json) throws Exception {
            return mutate("POST", path, json);
        }

        public HttpResponse<String> put(String path, String json) throws Exception {
            return mutate("PUT", path, json);
        }

        private HttpResponse<String> mutate(String method, String path, String json) throws Exception {
            return client.send(request(port, path).header("Content-Type", "application/json")
                            .header("X-CSRF-TOKEN", csrfToken)
                            .method(method, HttpRequest.BodyPublishers.ofString(json)).build(),
                    HttpResponse.BodyHandlers.ofString());
        }
    }
}
