package com.athensgame.platform.models;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public final class PlaySessionRequests {

    private PlaySessionRequests() {
    }

    public record SelectThread(@Min(1) int threadPosition) {
    }

    public record VerifyArrival(
            @Positive long locationId,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @NotNull @DecimalMin("0") Double accuracyMeters,
            @NotNull Long timestamp) {
    }

    public record AnswerFollowUp(@Positive long questionId, @Min(1) int optionPosition) {
    }
}
