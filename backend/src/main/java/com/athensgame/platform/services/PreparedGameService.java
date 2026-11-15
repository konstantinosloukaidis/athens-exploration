package com.athensgame.platform.services;

import java.util.List;

import com.athensgame.platform.entities.PreparedGame;
import com.athensgame.platform.models.PreparedGameDetails;
import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.models.PreparedGameSummary;
import com.athensgame.platform.models.enums.GameMode;

public interface PreparedGameService {

    List<PreparedGameSummary> findAvailable(GameMode mode);

    PreparedGameDetails findAvailable(Long gameId);

    PreparedGame requireAvailable(Long gameId, int version);

    PreparedGameSnapshot freezeAvailable(Long gameId, int version);
}
