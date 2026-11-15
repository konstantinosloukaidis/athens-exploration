package com.athensgame.platform.models;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

public record PlaySessionProgress(
        int activeThreadPosition,
        List<Long> completedLocationIds,
        Map<Long, Integer> followUpAnswers,
        OffsetDateTime finishedAt) {

    public PlaySessionProgress {
        completedLocationIds = List.copyOf(completedLocationIds);
        followUpAnswers = Map.copyOf(followUpAnswers);
    }

    public PlaySessionProgress() {
        this(1, List.of(), Map.of(), null);
    }
}
