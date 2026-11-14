package com.athensgame.platform.configurations;

import java.util.UUID;

import com.athensgame.platform.entities.Account;
import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.entities.LobbyState;
import com.athensgame.platform.entities.Mode;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import com.athensgame.platform.repositories.LobbyStateRepository;
import com.athensgame.platform.repositories.ModeRepository;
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
            AccountRepository accounts,
            LobbyRepository lobbies,
            LobbyMembershipRepository memberships,
            ModeRepository modes,
            LobbyStateRepository states) {
        return new FixtureRunner(accounts, lobbies, memberships, modes, states);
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
        private final ModeRepository modes;
        private final LobbyStateRepository states;

        FixtureRunner(
                AccountRepository accounts,
                LobbyRepository lobbies,
                LobbyMembershipRepository memberships,
                ModeRepository modes,
                LobbyStateRepository states) {
            this.accounts = accounts;
            this.lobbies = lobbies;
            this.memberships = memberships;
            this.modes = modes;
            this.states = states;
        }

        @Override
        @Transactional
        public void run(ApplicationArguments arguments) {
            Account user = accounts.findByEmail("user@athens.test")
                    .orElseThrow(() -> new IllegalStateException("Default fixture account user@athens.test is missing"));
            Account admin = accounts.findByEmail("admin@athens.test")
                    .orElseThrow(() -> new IllegalStateException("Default fixture account admin@athens.test is missing"));
            Mode city = modes.findByName(GameMode.CITY.name())
                    .orElseThrow(() -> new IllegalStateException("Game mode CITY is missing"));
            Mode museum = modes.findByName(GameMode.MUSEUM.name())
                    .orElseThrow(() -> new IllegalStateException("Game mode MUSEUM is missing"));
            LobbyState waiting = states.findByName(LobbyStatus.WAITING.name())
                    .orElseThrow(() -> new IllegalStateException("Lobby status WAITING is missing"));

            seedCity(SHARED_CITY, "Fixture: City - Shared Play", user, admin, city, waiting);
            seedCity(PERSONAL_CITY, "Fixture: City - Personal Trail", user, null, city, waiting);
            seedCity(ADMIN_CITY, "Fixture: City - Admin Isolation", admin, null, city, waiting);
            seedMuseum(user, admin, museum, waiting);
        }

        private void seedCity(
                UUID id, String title, Account gameMaster, Account player, Mode mode, LobbyState waiting) {
            if (lobbies.existsById(id)) {
                log.info("Skipping existing lobby fixture {} without changing it", id);
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(id, mode, title, waiting, 2));
            memberships.saveAndFlush(new LobbyMembership(
                    UUID.randomUUID(), lobby, gameMaster.id(), true, true));
            if (player != null) {
                memberships.saveAndFlush(new LobbyMembership(
                        UUID.randomUUID(), lobby, player.id(), true, false));
            }
            log.info("Created waiting City lobby fixture {}", id);
        }

        private void seedMuseum(Account user, Account admin, Mode mode, LobbyState waiting) {
            if (lobbies.existsById(SHARED_MUSEUM)) {
                log.info("Skipping existing Museum lobby fixture {} without changing it", SHARED_MUSEUM);
                return;
            }
            if (memberships.existsByAccountIdAndMode_NameAndActiveTrue(user.id(), mode.name())
                    || memberships.existsByAccountIdAndMode_NameAndActiveTrue(admin.id(), mode.name())) {
                log.info("Skipping shared Museum lobby fixture because a default account already has a current Museum membership");
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(
                    SHARED_MUSEUM, mode, "Fixture: Museum - Shared Preview", waiting, 2));
            memberships.saveAndFlush(new LobbyMembership(UUID.randomUUID(), lobby, user.id(), true, true));
            memberships.saveAndFlush(new LobbyMembership(UUID.randomUUID(), lobby, admin.id(), true, false, true, 2));
            log.info("Created waiting Museum lobby fixture {}", SHARED_MUSEUM);
        }

        private static UUID id(long suffix) {
            return UUID.fromString("00000000-0000-0000-0000-%012d".formatted(suffix));
        }
    }
}
