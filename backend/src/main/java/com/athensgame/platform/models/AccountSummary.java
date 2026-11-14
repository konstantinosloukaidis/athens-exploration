package com.athensgame.platform.models;

import java.util.UUID;

public record AccountSummary(UUID id, String email, String role) {
}
