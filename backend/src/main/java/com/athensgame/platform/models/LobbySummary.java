package com.athensgame.platform.models;


public record LobbySummary(
        Long id, String title, String status, int playerCount, int capacity, boolean isGameMaster) {
}
