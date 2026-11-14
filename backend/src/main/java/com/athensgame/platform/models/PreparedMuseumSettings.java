package com.athensgame.platform.models;

public record PreparedMuseumSettings(
        int durationMinutes,
        int playerCapacity,
        int questionCount,
        int teamCount,
        int playersPerTeam) implements PreparedGameSettings {
}
