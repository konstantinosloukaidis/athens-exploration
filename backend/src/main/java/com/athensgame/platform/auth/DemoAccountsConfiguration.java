package com.athensgame.platform.auth;

import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration(proxyBeanMethods = false)
@Profile("demo")
public class DemoAccountsConfiguration {

    private static final int BCRYPT_MAX_UTF8_BYTES = 72;

    @Bean
    ApplicationRunner demoAccounts(
            AccountRepository accounts,
            PasswordEncoder passwordEncoder,
            @Value("${platform.demo.user-password:}") String userPassword,
            @Value("${platform.demo.admin-password:}") String adminPassword) {
        validatePassword("DEMO_USER_PASSWORD", userPassword);
        validatePassword("DEMO_ADMIN_PASSWORD", adminPassword);
        return arguments -> {
            accounts.insertIfAbsent("user@athens.test", passwordEncoder.encode(userPassword));
            accounts.insertIfAbsent("admin@athens.test", passwordEncoder.encode(adminPassword));
            accounts.insertRoleIfAbsent("user@athens.test", "USER");
            accounts.insertRoleIfAbsent("admin@athens.test", "ADMIN");
        };
    }

    private static void validatePassword(String name, String password) {
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException(name + " must be set for the demo profile");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_UTF8_BYTES) {
            throw new IllegalArgumentException(name + " exceeds bcrypt's 72-byte UTF-8 limit");
        }
    }
}
