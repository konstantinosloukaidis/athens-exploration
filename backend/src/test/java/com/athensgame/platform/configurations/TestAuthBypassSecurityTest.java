package com.athensgame.platform.configurations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.athensgame.platform.controllers.AdminAccountsController;
import com.athensgame.platform.controllers.AuthController;
import com.athensgame.platform.controllers.LobbiesController;
import com.athensgame.platform.models.AccountSummary;
import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.services.AccountService;
import com.athensgame.platform.services.LobbyService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.BeanCreationException;
import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.format.FormatterRegistry;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.ConfigurableWebApplicationContext;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

class TestAuthBypassSecurityTest {

    @Test
    void defaultSecurityEnforcesSessionAndCsrfEvenWhenBypassDisabled() throws Exception {
        try (var context = startContext(null, "platform.auth.test-bypass.enabled=false")) {
            assertThat(context.getBeanProvider(TestAuthBypassFilter.class).getIfAvailable()).isNull();
            MockMvc mvc = mockMvc(context);

            mvc.perform(get("/api/auth/me"))
                    .andExpect(status().isUnauthorized());

            mvc.perform(post("/api/auth/logout"))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void bypassCannotActivateOutsideLocalOrTestProfiles() throws Exception {
        try (var context = startContext(
                null,
                "platform.auth.test-bypass.enabled=true",
                "platform.auth.test-bypass.default-email=user@athens.test")) {
            assertThat(context.getBeanProvider(TestAuthBypassFilter.class).getIfAvailable()).isNull();
            MockMvc mvc = mockMvc(context);

            mvc.perform(get("/api/auth/me"))
                    .andExpect(status().isUnauthorized());
            mvc.perform(post("/api/auth/logout"))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void bypassFailsFastInProductionProfile() {
        assertThatThrownBy(() -> {
            try (var ignored = startContext(
                    "prod",
                    "platform.auth.test-bypass.enabled=true",
                    "platform.auth.test-bypass.default-email=user@athens.test")) {
                // startup must fail
            }
        }).isInstanceOf(BeanCreationException.class)
                .hasRootCauseInstanceOf(IllegalStateException.class);
    }

    @Test
    void testProfileStillEnforcesAuthUnlessBypassExplicitlyEnabled() throws Exception {
        try (var context = startContext("test")) {
            assertThat(context.getBeanProvider(TestAuthBypassFilter.class).getIfAvailable()).isNull();
            MockMvc mvc = mockMvc(context);

            mvc.perform(get("/api/auth/me"))
                    .andExpect(status().isUnauthorized());
            mvc.perform(post("/api/auth/logout"))
                    .andExpect(status().isForbidden());
        }
    }

    @Test
    void testProfileWithExplicitBypassAuthenticatesDefaultAndHeaderUsersAndRespectsRoles() throws Exception {
        try (var context = startContext(
                "test",
                "platform.auth.test-bypass.enabled=true",
                "platform.auth.test-bypass.default-email=user@athens.test")) {
            assertThat(context.getBeanProvider(TestAuthBypassFilter.class).getIfAvailable()).isNotNull();
            MockMvc mvc = mockMvc(context);

            mvc.perform(get("/api/auth/me"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.email").value("user@athens.test"));

            mvc.perform(get("/api/lobbies").param("mode", "city"))
                    .andExpect(status().isOk());

            mvc.perform(get("/api/admin/accounts"))
                    .andExpect(status().isForbidden());

            mvc.perform(get("/api/admin/accounts")
                            .header(TestAuthBypassProperties.DEFAULT_HEADER_NAME, "admin@athens.test"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].email").value("admin@athens.test"));

            mvc.perform(post("/api/auth/logout"))
                    .andExpect(status().isNoContent());
        }
    }

    private static ConfigurableWebApplicationContext startContext(String profile, String... properties) {
        var context = new AnnotationConfigWebApplicationContext();
        context.setServletContext(new MockServletContext());
        if (profile != null) {
            context.getEnvironment().setActiveProfiles(profile);
        }
        TestPropertyValues.of(
                        "platform.auth.session-timeout=30m",
                        "platform.auth.allowed-origins=http://localhost:8080")
                .and(properties)
                .applyTo(context);
        context.register(TestWebApp.class);
        context.refresh();
        return context;
    }

    private static MockMvc mockMvc(ConfigurableWebApplicationContext context) {
        Filter securityFilterChain = context.getBean("springSecurityFilterChain", Filter.class);
        return MockMvcBuilders.webAppContextSetup(context)
                .addFilters(securityFilterChain)
                .build();
    }

    @Configuration
    @EnableWebMvc
    @EnableWebSecurity
    @Import({
            SecurityConfiguration.class,
            TestAuthBypassConfiguration.class,
            GameModeConverter.class,
            AuthController.class,
            AdminAccountsController.class,
            LobbiesController.class
    })
    static class TestWebApp implements WebMvcConfigurer {

        private final GameModeConverter gameModeConverter;

        TestWebApp(GameModeConverter gameModeConverter) {
            this.gameModeConverter = gameModeConverter;
        }

        @Override
        public void addFormatters(FormatterRegistry registry) {
            registry.addConverter(gameModeConverter);
        }

        @Bean
        AccountService accountService() {
            AccountService service = mock(AccountService.class);
            var user = new AccountUserDetails(1L, "user@athens.test", "hash", List.of("USER"), "user");
            var admin = new AccountUserDetails(2L, "admin@athens.test", "hash", List.of("ADMIN"), "admin");
            when(service.loadUserByUsername("user@athens.test")).thenReturn(user);
            when(service.loadUserByUsername("admin@athens.test")).thenReturn(admin);
            when(service.loadUserByUsername("missing@athens.test"))
                    .thenThrow(new UsernameNotFoundException("missing"));
            when(service.findAllSummaries()).thenReturn(List.of(
                    new AccountSummary(2L, "admin@athens.test", "ADMIN", "admin")));
            return service;
        }

        @Bean
        LobbyService lobbyService() {
            LobbyService service = mock(LobbyService.class);
            when(service.findMyLobbies(1L, GameMode.CITY)).thenReturn(List.of());
            return service;
        }
    }
}
