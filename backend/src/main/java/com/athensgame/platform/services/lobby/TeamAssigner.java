package com.athensgame.platform.services.lobby;

import java.util.List;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.models.LobbyRules;

public final class TeamAssigner {

    private TeamAssigner() {
    }

    public static int nextTeam(Lobby lobby, List<LobbyMembership> active) {
        boolean firstTaken = active.stream().anyMatch(member -> member.teamNumber() == LobbyRules.FIRST_TEAM);
        return lobby.isMuseum() && firstTaken ? LobbyRules.SECOND_TEAM : LobbyRules.FIRST_TEAM;
    }
}
