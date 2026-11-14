package com.athensgame.platform.models;

import java.util.List;
import java.util.UUID;

import com.athensgame.platform.models.enums.GameMode;

public record PlaySessionSnapshot(
        UUID gameId,
        int gameVersion,
        PreparedGameSnapshot content,
        Rules rules,
        List<Participant> participants) {

    public PlaySessionSnapshot {
        participants = List.copyOf(participants);
    }

    public record Rules(GameMode mode, int capacity, boolean followUpsEnabled, int durationMinutes) {
    }

    public record Participant(UUID accountId, boolean gameMaster, boolean ready, int teamNumber) {
    }
}
