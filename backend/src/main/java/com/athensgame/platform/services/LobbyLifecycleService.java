package com.athensgame.platform.services;


import com.athensgame.platform.models.LobbyLifecycleRequests.StartLobby;
import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.models.LobbyLifecycleRequests.CreateLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.JoinLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.SetReadiness;

public interface LobbyLifecycleService {

    LobbyDetails create(Long accountId, CreateLobby request);

    LobbyDetails details(Long accountId, Long lobbyId);

    InvitationDetails invitation(Long accountId, Long lobbyId);

    LobbyDetails join(Long accountId, JoinLobby request);

    LobbyDetails readiness(Long accountId, SetReadiness request);

    LobbyDetails start(Long accountId, StartLobby request);
}
