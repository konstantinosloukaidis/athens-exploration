package com.athensgame.platform.services;

import java.util.List;

import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.LobbySummary;

public interface LobbyService {

    List<LobbySummary> findMyLobbies(Long accountId, GameMode mode);
}
