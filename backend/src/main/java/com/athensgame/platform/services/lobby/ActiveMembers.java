package com.athensgame.platform.services.lobby;

import java.util.List;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyAccount;
import com.athensgame.platform.repositories.LobbyAccountRepository;
import org.springframework.stereotype.Component;

@Component
public class ActiveMembers {

    private final LobbyAccountRepository memberships;

    public ActiveMembers(LobbyAccountRepository memberships) {
        this.memberships = memberships;
    }

    public List<LobbyAccount> of(Lobby lobby) {
        return memberships.findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(lobby.id());
    }
}
