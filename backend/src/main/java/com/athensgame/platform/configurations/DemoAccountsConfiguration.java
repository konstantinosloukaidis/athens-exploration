package com.athensgame.platform.configurations;

import com.athensgame.platform.services.AccountService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration(proxyBeanMethods = false)
@Profile("demo")
public class DemoAccountsConfiguration {

    @Bean
    ApplicationRunner demoAccounts(
            AccountService accounts,
            @Value("${platform.demo.user-password:}") String userPassword,
            @Value("${platform.demo.admin-password:}") String adminPassword) {
        return arguments -> accounts.initializeDemoAccounts(userPassword, adminPassword);
    }
}
