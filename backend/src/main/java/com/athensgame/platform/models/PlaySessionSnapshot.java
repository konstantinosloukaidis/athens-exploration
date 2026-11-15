package com.athensgame.platform.models;

import java.util.List;

import com.athensgame.platform.models.enums.GameMode;

public record PlaySessionSnapshot(
        Long gameId,
        int gameVersion,
        PreparedGameSnapshot content,
        Rules rules,
        List<Participant> participants) {

    public PlaySessionSnapshot {
        participants = List.copyOf(participants);
    }

    public record Rules(GameMode mode, int capacity, boolean followUpsEnabled, int durationMinutes) {
    }

    public record Participant(Long accountId, boolean gameMaster, boolean ready, int teamNumber) {
    }
}
