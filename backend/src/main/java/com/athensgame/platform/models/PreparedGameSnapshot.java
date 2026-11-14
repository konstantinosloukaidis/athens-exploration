package com.athensgame.platform.models;

import java.util.List;
import java.util.UUID;

import com.athensgame.platform.models.enums.GameMode;

public record PreparedGameSnapshot(
        UUID gameId,
        int version,
        GameMode mode,
        String titleEn,
        String titleEl,
        String descriptionEn,
        String descriptionEl,
        Rules rules,
        List<ThreadContent> threads,
        List<QuestionContent> questions) {

    public PreparedGameSnapshot {
        threads = List.copyOf(threads);
        questions = List.copyOf(questions);
    }

    public record Rules(GameMode mode, int durationMinutes, int playerCapacity, CityRules city, MuseumRules museum) {
    }

    public record CityRules(
            int threadCount,
            List<Integer> locationsPerThread,
            int maxActiveThreads,
            boolean optionalFollowUpsUnscored,
            int teamCount,
            int playersPerTeam) {
        public CityRules {
            locationsPerThread = List.copyOf(locationsPerThread);
        }
    }

    public record MuseumRules(int questionCount, int teamCount, int playersPerTeam) {
    }

    public record ThreadContent(int position, List<LocationContent> locations) {
        public ThreadContent {
            locations = List.copyOf(locations);
        }
    }

    public record LocationContent(
            UUID id,
            int position,
            double latitude,
            double longitude,
            int arrivalRadiusMeters,
            String clueEn,
            String clueEl,
            boolean siteValidated) {
    }

    public record QuestionContent(
            UUID id,
            int position,
            UUID locationId,
            String promptEn,
            String promptEl,
            String answerEn,
            String answerEl,
            String explanationEn,
            String explanationEl,
            String provenanceEn,
            String provenanceEl,
            List<AnswerOptionContent> answerOptions) {
        public QuestionContent {
            answerOptions = List.copyOf(answerOptions);
        }
    }

    public record AnswerOptionContent(int position, String textEn, String textEl, boolean correct) {
    }
}
