package com.athensgame.platform.models;

import java.time.OffsetDateTime;
import java.util.List;

public final class LobbyLifecycleViews {

    private LobbyLifecycleViews() {
    }

    public record LobbyDetails(
            Long id,
            SelectedGame game,
            String status,
            int capacity,
            int playerCount,
            Boolean followUpsEnabled,
            boolean everyoneReady,
            List<Participant> participants,
            Long playSessionId,
            OffsetDateTime startedAt,
            OffsetDateTime deadline) {

        public LobbyDetails {
            participants = List.copyOf(participants);
        }
    }

    public record SelectedGame(Long id, int version, String mode, String title) {
    }

    public record Participant(Long accountId, boolean gameMaster, boolean ready, int teamNumber) {
    }

    public record InvitationDetails(Long lobbyId, String invitationToken) {
    }
}
