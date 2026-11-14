package com.athensgame.platform.configurations;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("platform.database")
public record DatabaseConfiguration(
        @NotBlank String host,
        @Min(1) @Max(65535) int port,
        @NotBlank(message = "DB_NAME must be set and nonblank") String name,
        @NotBlank(message = "DB_USER must be set and nonblank") String username,
        @NotBlank(message = "DB_PASSWORD must be set and nonblank") String password) {

    @Override
    public String toString() {
        return "DatabaseConfiguration[credentials redacted]";
    }
}
