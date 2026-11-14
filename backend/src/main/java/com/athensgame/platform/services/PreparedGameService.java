package com.athensgame.platform.services;

import java.util.List;
import java.util.UUID;

import com.athensgame.platform.entities.PreparedGame;
import com.athensgame.platform.models.PreparedGameDetails;
import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.models.PreparedGameSummary;
import com.athensgame.platform.models.enums.GameMode;

public interface PreparedGameService {

    List<PreparedGameSummary> findAvailable(GameMode mode);

    PreparedGameDetails findAvailable(UUID gameId);

    PreparedGame requireAvailable(UUID gameId, int version);

    PreparedGameSnapshot freezeAvailable(UUID gameId, int version);
}
