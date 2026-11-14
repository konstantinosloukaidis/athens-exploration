package com.athensgame.platform.services.lobby;

import java.util.List;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import org.springframework.stereotype.Component;

@Component
public class ActiveMembers {

    private final LobbyMembershipRepository memberships;

    public ActiveMembers(LobbyMembershipRepository memberships) {
        this.memberships = memberships;
    }

    public List<LobbyMembership> of(Lobby lobby) {
        return memberships.findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(lobby.id());
    }
}
