package com.athensgame.platform.configurations;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.Duration;
import java.util.Arrays;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("platform.auth")
public record AuthProperties(Duration sessionTimeout, String allowedOrigins) {

    public AuthProperties {
        if (sessionTimeout == null || sessionTimeout.isZero() || sessionTimeout.isNegative()) {
            throw new IllegalArgumentException("platform.auth.session-timeout must be positive");
        }
        parseAllowedOrigins(allowedOrigins);
    }

    public List<String> allowedOriginList() {
        return parseAllowedOrigins(allowedOrigins);
    }

    private static List<String> parseAllowedOrigins(String configuredOrigins) {
        if (configuredOrigins == null || configuredOrigins.isBlank()) {
            throw new IllegalArgumentException("platform.auth.allowed-origins must not be empty");
        }
        return Arrays.stream(configuredOrigins.split(",", -1))
                .map(String::trim)
                .map(AuthProperties::validateOrigin)
                .toList();
    }

    private static String validateOrigin(String origin) {
        try {
            URI uri = new URI(origin);
            String host = uri.getHost();
            if (origin.isBlank() || origin.contains("*")
                    || !("http".equals(uri.getScheme()) || "https".equals(uri.getScheme()))
                    || host == null || uri.getRawAuthority().endsWith(":")
                    || uri.getRawUserInfo() != null
                    || (uri.getRawPath() != null && !uri.getRawPath().isEmpty())
                    || uri.getRawQuery() != null || uri.getRawFragment() != null
                    || uri.getPort() == 0 || uri.getPort() > 65535) {
                throw new IllegalArgumentException("AUTH_ALLOWED_ORIGINS contains an invalid origin");
            }
            return origin;
        }
        catch (URISyntaxException exception) {
            throw new IllegalArgumentException("AUTH_ALLOWED_ORIGINS contains an invalid origin");
        }
    }
}
