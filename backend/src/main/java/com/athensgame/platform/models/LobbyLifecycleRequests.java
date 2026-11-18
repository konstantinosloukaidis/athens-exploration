package com.athensgame.platform.models;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public final class LobbyLifecycleRequests {

    private LobbyLifecycleRequests() {
    }

    public record CreateLobby(
            @NotNull Long gameId, @NotNull @Positive Integer version, Boolean followUpsEnabled) {
    }

    public record JoinLobby(@NotBlank @Size(max = 8) String invitationToken) {
    }

    public record SetReadiness(@NotNull Long lobbyId, @NotNull Boolean ready) {
    }

    public record StartLobby(@NotNull Long lobbyId) {
    }
}
