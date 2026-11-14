package com.athensgame.platform.services;

import java.util.UUID;

import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import tools.jackson.databind.JsonNode;

public interface LobbyLifecycleService {

    LobbyDetails create(UUID accountId, JsonNode request);

    LobbyDetails details(UUID accountId, UUID lobbyId);

    InvitationDetails invitation(UUID accountId, UUID lobbyId);

    LobbyDetails join(UUID accountId, JsonNode request);

    LobbyDetails readiness(UUID accountId, UUID lobbyId, JsonNode request);

    LobbyDetails start(UUID accountId, UUID lobbyId, JsonNode request);
}
