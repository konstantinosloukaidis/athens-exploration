package com.athensgame.platform.configurations;

import java.util.UUID;

import com.athensgame.platform.entities.Account;
import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.models.GameMode;
import com.athensgame.platform.models.LobbyStatus;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.transaction.annotation.Transactional;

@Configuration(proxyBeanMethods = false)
@Profile("local & lobby-fixtures & !prod & !production")
public class LobbyFixturesConfiguration {

    @Bean
    ApplicationRunner lobbyFixtureInitializer(
            AccountRepository accounts, LobbyRepository lobbies, LobbyMembershipRepository memberships) {
        return new FixtureRunner(accounts, lobbies, memberships);
    }

    private static class FixtureRunner implements ApplicationRunner {

        private static final Logger log = LoggerFactory.getLogger(FixtureRunner.class);
        private static final UUID SHARED_CITY = id(201);
        private static final UUID PERSONAL_CITY = id(202);
        private static final UUID ADMIN_CITY = id(203);
        private static final UUID SHARED_MUSEUM = id(204);

        private final AccountRepository accounts;
        private final LobbyRepository lobbies;
        private final LobbyMembershipRepository memberships;

        FixtureRunner(
                AccountRepository accounts, LobbyRepository lobbies, LobbyMembershipRepository memberships) {
            this.accounts = accounts;
            this.lobbies = lobbies;
            this.memberships = memberships;
        }

        @Override
        @Transactional
        public void run(ApplicationArguments arguments) {
            Account user = accounts.findByEmail("user@athens.test")
                    .orElseThrow(() -> new IllegalStateException("Default fixture account user@athens.test is missing"));
            Account admin = accounts.findByEmail("admin@athens.test")
                    .orElseThrow(() -> new IllegalStateException("Default fixture account admin@athens.test is missing"));

            seedCity(SHARED_CITY, "Fixture: City - Shared Play", user, admin);
            seedCity(PERSONAL_CITY, "Fixture: City - Personal Trail", user, null);
            seedCity(ADMIN_CITY, "Fixture: City - Admin Isolation", admin, null);
            seedMuseum(user, admin);
        }

        private void seedCity(UUID id, String title, Account gameMaster, Account player) {
            if (lobbies.existsById(id)) {
                log.info("Skipping existing lobby fixture {} without changing it", id);
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(id, GameMode.CITY, title, LobbyStatus.WAITING, 2));
            memberships.saveAndFlush(new LobbyMembership(
                    UUID.randomUUID(), lobby, gameMaster.id(), GameMode.CITY, true, true));
            if (player != null) {
                memberships.saveAndFlush(new LobbyMembership(
                        UUID.randomUUID(), lobby, player.id(), GameMode.CITY, true, false));
            }
            log.info("Created waiting City lobby fixture {}", id);
        }

        private void seedMuseum(Account user, Account admin) {
            if (lobbies.existsById(SHARED_MUSEUM)) {
                log.info("Skipping existing Museum lobby fixture {} without changing it", SHARED_MUSEUM);
                return;
            }
            if (memberships.existsByAccountIdAndModeAndActiveTrue(user.id(), GameMode.MUSEUM)
                    || memberships.existsByAccountIdAndModeAndActiveTrue(admin.id(), GameMode.MUSEUM)) {
                log.info("Skipping shared Museum lobby fixture because a default account already has a current Museum membership");
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(
                    SHARED_MUSEUM, GameMode.MUSEUM, "Fixture: Museum - Shared Preview", LobbyStatus.WAITING, 2));
            memberships.saveAndFlush(new LobbyMembership(UUID.randomUUID(), lobby, user.id(), GameMode.MUSEUM, true, true));
            memberships.saveAndFlush(new LobbyMembership(UUID.randomUUID(), lobby, admin.id(), GameMode.MUSEUM, true, false));
            log.info("Created waiting Museum lobby fixture {}", SHARED_MUSEUM);
        }

        private static UUID id(long suffix) {
            return UUID.fromString("00000000-0000-0000-0000-%012d".formatted(suffix));
        }
    }
}
