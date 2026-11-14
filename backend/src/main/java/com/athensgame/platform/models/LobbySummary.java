package com.athensgame.platform.models;

import java.util.UUID;

public record LobbySummary(
        UUID id, String title, String status, int playerCount, int capacity, boolean isGameMaster) {
}
