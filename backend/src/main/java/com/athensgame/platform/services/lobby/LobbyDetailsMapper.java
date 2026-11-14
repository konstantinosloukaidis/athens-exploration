package com.athensgame.platform.services.lobby;

import java.util.List;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.entities.PlaySession;
import com.athensgame.platform.models.ApiNames;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.Participant;
import com.athensgame.platform.models.LobbyLifecycleViews.SelectedGame;
import com.athensgame.platform.repositories.PlaySessionRepository;
import org.springframework.stereotype.Component;

@Component
public class LobbyDetailsMapper {

    private final ActiveMembers activeMembers;
    private final PlaySessionRepository sessions;

    public LobbyDetailsMapper(ActiveMembers activeMembers, PlaySessionRepository sessions) {
        this.activeMembers = activeMembers;
        this.sessions = sessions;
    }

    public LobbyDetails toDetails(Lobby lobby) {
        List<LobbyMembership> members = activeMembers.of(lobby);
        PlaySession session = sessions.findByLobbyId(lobby.id()).orElse(null);
        return new LobbyDetails(
                lobby.id(),
                selectedGame(lobby),
                ApiNames.of(lobby.status()),
                lobby.capacity(),
                members.size(),
                lobby.followUpsEnabled(),
                lobby.isFilledWithReady(members),
                members.stream().map(LobbyDetailsMapper::participant).toList(),
                session == null ? null : session.id(),
                session == null ? null : session.startedAt(),
                session == null ? null : session.deadline());
    }

    private static SelectedGame selectedGame(Lobby lobby) {
        if (!lobby.hasSelectedGame()) {
            return null;
        }
        return new SelectedGame(
                lobby.selectedGameId(), lobby.selectedGameVersion(), ApiNames.of(lobby.mode()), lobby.title());
    }

    private static Participant participant(LobbyMembership member) {
        return new Participant(member.accountId(), member.gameMaster(), member.ready(), member.teamNumber());
    }
}
