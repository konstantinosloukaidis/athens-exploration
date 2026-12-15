package com.athensgame.platform.models;

import java.time.OffsetDateTime;
import java.util.List;

public final class PlaySessionViews {

    private PlaySessionViews() {
    }

    public record Details(
            Long id,
            Long lobbyId,
            String title,
            String status,
            OffsetDateTime deadline,
            int durationMinutes,
            int activeThreadPosition,
            Long currentLocationId,
            List<ThreadView> threads,
            List<LocationView> locations,
            List<FollowUpView> followUps) {
    }

    public record ThreadView(int position, int totalLocations, int completedLocations) {
    }

    public record LocationView(
            Long id,
            int threadPosition,
            int position,
            String clue,
            boolean completed,
            String explanation) {
    }

    public record FollowUpView(
            Long id,
            Long locationId,
            String prompt,
            List<OptionView> options,
            Integer selectedOptionPosition,
            Integer correctOptionPosition,
            String explanation) {
    }

    public record OptionView(int position, String text) {
    }
}
