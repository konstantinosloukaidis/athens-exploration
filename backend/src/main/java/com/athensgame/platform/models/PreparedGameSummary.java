package com.athensgame.platform.models;


public record PreparedGameSummary(
        Long id,
        int version,
        String mode,
        String title,
        String description,
        boolean demo,
        boolean premium,
        PreparedGameSettings settings) {
}
