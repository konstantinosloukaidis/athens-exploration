package com.athensgame.platform.services.impl;

import java.util.List;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.models.LobbySummary;
import com.athensgame.platform.repositories.LobbyRepository;
import com.athensgame.platform.services.LobbyService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LobbyServiceImpl implements LobbyService {

    private final LobbyRepository lobbies;

    public LobbyServiceImpl(LobbyRepository lobbies) {
        this.lobbies = lobbies;
    }

    @Override
    public List<LobbySummary> findMyLobbies(Long accountId, GameMode mode) {
        return lobbies.findDistinctByMembershipsAccountIdAndMembershipsActiveTrueAndMode_NameOrderByCreatedAtDescIdAsc(
                        accountId, mode.name())
                .stream()
                .map(lobby -> toSummary(lobby, accountId))
                .toList();
    }

    private static LobbySummary toSummary(Lobby lobby, Long accountId) {
        var currentMembership = lobby.memberships().stream()
                .filter(membership -> membership.active() && membership.accountId().equals(accountId))
                .findFirst()
                .orElseThrow();
        int playerCount = Math.toIntExact(lobby.memberships().stream().filter(LobbyMembership::active).count());
        String status = lobby.status() == LobbyStatus.PLAYING ? "inRoute"
                : lobby.status() == LobbyStatus.FINISHED ? "finished" : "waiting";
        return new LobbySummary(
                lobby.id(), lobby.title(), status, playerCount, lobby.capacity(), currentMembership.gameMaster());
    }
}
