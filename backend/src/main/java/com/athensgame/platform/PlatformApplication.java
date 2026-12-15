package com.athensgame.platform;

import com.athensgame.platform.configurations.ArrivalProperties;
import com.athensgame.platform.configurations.DatabaseConfiguration;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
@EnableConfigurationProperties({DatabaseConfiguration.class, ArrivalProperties.class})
public class PlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(PlatformApplication.class, args);
    }

    @Bean
    @ConfigurationProperties("spring.datasource.hikari")
    HikariDataSource dataSource(DatabaseConfiguration configuration) {
        var dataSource = new HikariDataSource();
        dataSource.setJdbcUrl("jdbc:postgresql://%s:%d/%s?connectTimeout=5&socketTimeout=5"
                .formatted(configuration.host(), configuration.port(), configuration.name()));
        dataSource.setUsername(configuration.username());
        dataSource.setPassword(configuration.password());
        return dataSource;
    }
}
