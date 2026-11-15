package com.athensgame.platform.configurations;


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
        private static final String SHARED_CITY = "Fixture: City - Shared Play";
        private static final String PERSONAL_CITY = "Fixture: City - Personal Trail";
        private static final String ADMIN_CITY = "Fixture: City - Admin Isolation";
        private static final String SHARED_MUSEUM = "Fixture: Museum - Shared Preview";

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

            seedCity(SHARED_CITY, user, admin, city, waiting);
            seedCity(PERSONAL_CITY, user, null, city, waiting);
            seedCity(ADMIN_CITY, admin, null, city, waiting);
            seedMuseum(user, admin, museum, waiting);
        }

        private void seedCity(
                String title, Account gameMaster, Account player, Mode mode, LobbyState waiting) {
            if (lobbies.existsByTitle(title)) {
                log.info("Skipping existing lobby fixture {} without changing it", title);
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(mode, title, waiting, 2));
            memberships.saveAndFlush(new LobbyMembership(
                    lobby, gameMaster.id(), true, true));
            if (player != null) {
                memberships.saveAndFlush(new LobbyMembership(
                        lobby, player.id(), true, false));
            }
            log.info("Created waiting City lobby fixture {}", lobby.id());
        }

        private void seedMuseum(Account user, Account admin, Mode mode, LobbyState waiting) {
            if (lobbies.existsByTitle(SHARED_MUSEUM)) {
                log.info("Skipping existing Museum lobby fixture {} without changing it", SHARED_MUSEUM);
                return;
            }
            if (memberships.existsByAccountIdAndMode_NameAndActiveTrue(user.id(), mode.name())
                    || memberships.existsByAccountIdAndMode_NameAndActiveTrue(admin.id(), mode.name())) {
                log.info("Skipping shared Museum lobby fixture because a default account already has a current Museum membership");
                return;
            }
            Lobby lobby = lobbies.saveAndFlush(new Lobby(mode, SHARED_MUSEUM, waiting, 2));
            memberships.saveAndFlush(new LobbyMembership(lobby, user.id(), true, true));
            memberships.saveAndFlush(new LobbyMembership(lobby, admin.id(), true, false, true, 2));
            log.info("Created waiting Museum lobby fixture {}", lobby.id());
        }
    }
}
