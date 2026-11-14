package com.athensgame.platform.models;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public final class LobbyLifecycleRequests {

    private LobbyLifecycleRequests() {
    }

    public record CreateLobby(
            @NotNull UUID gameId, @NotNull @Positive Integer version, Boolean followUpsEnabled) {
    }

    public record JoinLobby(@NotBlank @Size(max = 36) String invitationToken) {
    }

    public record SetReadiness(@NotNull Boolean ready) {
    }

    // Start takes no fields; the record exists so unknown properties are rejected.
    public record StartLobby() {
    }
}
