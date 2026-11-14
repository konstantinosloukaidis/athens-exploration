package com.athensgame.platform.models;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class LobbyLifecycleViews {

    private LobbyLifecycleViews() {
    }

    public record LobbyDetails(
            UUID id,
            SelectedGame game,
            String status,
            int capacity,
            int playerCount,
            Boolean followUpsEnabled,
            boolean everyoneReady,
            List<Participant> participants,
            UUID playSessionId,
            OffsetDateTime startedAt,
            OffsetDateTime deadline) {

        public LobbyDetails {
            participants = List.copyOf(participants);
        }
    }

    public record SelectedGame(UUID id, int version, String mode, String title) {
    }

    public record Participant(UUID accountId, boolean gameMaster, boolean ready, int teamNumber) {
    }

    public record InvitationDetails(UUID lobbyId, String invitationToken) {
    }
}
