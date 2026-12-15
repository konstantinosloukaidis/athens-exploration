package com.athensgame.platform.configurations;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("platform.auth.test-bypass")
public record TestAuthBypassProperties(
        boolean enabled,
        String defaultEmail,
        String headerName) {

    public static final String DEFAULT_HEADER_NAME = "X-Test-User-Email";

    public TestAuthBypassProperties {
        if (headerName == null || headerName.isBlank()) {
            headerName = DEFAULT_HEADER_NAME;
        }
    }
}
