package com.athensgame.platform.configurations;

import com.athensgame.platform.services.AccountService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration(proxyBeanMethods = false)
@Profile("(local | test) & !prod & !production")
@ConditionalOnProperty(prefix = "platform.auth.test-bypass", name = "enabled", havingValue = "true")
public class TestAuthBypassConfiguration {

    @Bean
    TestAuthBypassFilter testAuthBypassFilter(
            AccountService accounts, TestAuthBypassProperties properties) {
        return new TestAuthBypassFilter(accounts, properties);
    }
}
