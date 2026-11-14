package com.athensgame.platform.services;

import java.util.UUID;

import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.models.LobbyLifecycleRequests.CreateLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.JoinLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.SetReadiness;

public interface LobbyLifecycleService {

    LobbyDetails create(UUID accountId, CreateLobby request);

    LobbyDetails details(UUID accountId, UUID lobbyId);

    InvitationDetails invitation(UUID accountId, UUID lobbyId);

    LobbyDetails join(UUID accountId, JoinLobby request);

    LobbyDetails readiness(UUID accountId, UUID lobbyId, SetReadiness request);

    LobbyDetails start(UUID accountId, UUID lobbyId);
}
