package com.athensgame.platform.models;


public record PreparedGameDetails(
        Long id,
        int version,
        String mode,
        String title,
        String description,
        boolean demo,
        boolean premium,
        PreparedGameSettings settings) {
}
