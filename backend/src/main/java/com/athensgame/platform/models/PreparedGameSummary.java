package com.athensgame.platform.models;

import java.util.UUID;

public record PreparedGameSummary(
        UUID id,
        int version,
        String mode,
        String title,
        String description,
        boolean demo,
        PreparedGameSettings settings) {
}
