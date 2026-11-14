package com.athensgame.platform.models;

import java.util.UUID;

public record PreparedGameDetails(
        UUID id,
        int version,
        String mode,
        PreparedBilingualText title,
        PreparedBilingualText description,
        boolean demo,
        PreparedGameSettings settings) {
}
