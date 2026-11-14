package com.athensgame.platform.services.lobby;

import java.util.UUID;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import org.springframework.stereotype.Component;

@Component
public class LobbyLocator {

    private final AccountRepository accounts;
    private final LobbyRepository lobbies;
    private final LobbyMembershipRepository memberships;

    public LobbyLocator(
            AccountRepository accounts, LobbyRepository lobbies, LobbyMembershipRepository memberships) {
        this.accounts = accounts;
        this.lobbies = lobbies;
        this.memberships = memberships;
    }

    public void lockAccount(UUID accountId) {
        accounts.findByIdForUpdate(accountId)
                .orElseThrow(() -> new PlatformException(ErrorCode.ACCOUNT_UNAVAILABLE));
    }

    public Lobby find(UUID lobbyId) {
        return lobbies.findById(lobbyId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public Lobby lock(UUID lobbyId) {
        return lobbies.findByIdForUpdate(lobbyId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public LobbyMembership requireMember(UUID lobbyId, UUID accountId) {
        return memberships.findByLobbyIdAndAccountIdAndActiveTrue(lobbyId, accountId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public Lobby findForMember(UUID lobbyId, UUID accountId) {
        Lobby lobby = find(lobbyId);
        requireMember(lobby.id(), accountId);
        return lobby;
    }
}
