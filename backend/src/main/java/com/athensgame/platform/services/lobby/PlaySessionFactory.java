package com.athensgame.platform.services.lobby;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.entities.PlaySession;
import com.athensgame.platform.models.LobbyRules;
import com.athensgame.platform.models.PlaySessionSnapshot;
import com.athensgame.platform.services.PreparedGameService;
import org.springframework.stereotype.Component;

@Component
public class PlaySessionFactory {

    private final PreparedGameService preparedGames;

    public PlaySessionFactory(PreparedGameService preparedGames) {
        this.preparedGames = preparedGames;
    }

    public PlaySession create(Lobby lobby, List<LobbyMembership> players) {
        OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        OffsetDateTime deadline = startedAt.plusMinutes(LobbyRules.SESSION_MINUTES);
        return new PlaySession(UUID.randomUUID(), lobby, snapshot(lobby, players), startedAt, deadline);
    }

    private PlaySessionSnapshot snapshot(Lobby lobby, List<LobbyMembership> players) {
        var content = preparedGames.freezeAvailable(lobby.selectedGameId(), lobby.selectedGameVersion());
        var rules = new PlaySessionSnapshot.Rules(
                lobby.mode(), lobby.capacity(), lobby.followUpsEnabled(), LobbyRules.SESSION_MINUTES);
        var participants = players.stream()
                .map(player -> new PlaySessionSnapshot.Participant(
                        player.accountId(), player.gameMaster(), player.ready(), player.teamNumber()))
                .toList();
        return new PlaySessionSnapshot(
                lobby.selectedGameId(), lobby.selectedGameVersion(), content, rules, participants);
    }
}
