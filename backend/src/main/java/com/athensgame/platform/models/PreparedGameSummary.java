package com.athensgame.platform.models;

import java.util.UUID;

public record PreparedGameSummary(
        UUID id,
        int version,
        String mode,
        PreparedBilingualText title,
        PreparedBilingualText description,
        boolean demo,
        PreparedGameSettings settings) {
}
