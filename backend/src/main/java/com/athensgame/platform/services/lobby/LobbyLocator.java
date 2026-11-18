package com.athensgame.platform.services.lobby;


import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyAccount;
import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.repositories.LobbyAccountRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import org.springframework.stereotype.Component;

@Component
public class LobbyLocator {

    private final AccountRepository accounts;
    private final LobbyRepository lobbies;
    private final LobbyAccountRepository memberships;

    public LobbyLocator(
            AccountRepository accounts, LobbyRepository lobbies, LobbyAccountRepository memberships) {
        this.accounts = accounts;
        this.lobbies = lobbies;
        this.memberships = memberships;
    }

    public void lockAccount(Long accountId) {
        accounts.findByIdForUpdate(accountId)
                .orElseThrow(() -> new PlatformException(ErrorCode.ACCOUNT_UNAVAILABLE));
    }

    public Lobby find(Long lobbyId) {
        return lobbies.findById(lobbyId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public Lobby lock(Long lobbyId) {
        return lobbies.findByIdForUpdate(lobbyId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public LobbyAccount requireMember(Long lobbyId, Long accountId) {
        return memberships.findByLobbyIdAndAccountIdAndActiveTrue(lobbyId, accountId)
                .orElseThrow(() -> new PlatformException(ErrorCode.LOBBY_UNAVAILABLE));
    }

    public Lobby findForMember(Long lobbyId, Long accountId) {
        Lobby lobby = find(lobbyId);
        requireMember(lobby.id(), accountId);
        return lobby;
    }
}
