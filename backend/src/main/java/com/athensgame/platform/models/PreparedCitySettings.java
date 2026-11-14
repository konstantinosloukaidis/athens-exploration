package com.athensgame.platform.models;

import java.util.List;

public record PreparedCitySettings(
        int durationMinutes,
        int playerCapacity,
        int threadCount,
        List<Integer> locationsPerThread,
        int maxActiveThreads,
        boolean optionalFollowUpsUnscored,
        int teamCount,
        int playersPerTeam) implements PreparedGameSettings {

    public PreparedCitySettings {
        locationsPerThread = List.copyOf(locationsPerThread);
    }
}
