package com.athensgame.platform.configurations;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("platform.arrival")
public record ArrivalProperties(
        Duration maxAge,
        double maxAccuracyMeters,
        Duration maxFutureSkew) {

    public static final Duration DEFAULT_MAX_AGE = Duration.ofSeconds(15);
    public static final double DEFAULT_MAX_ACCURACY_METERS = 50.0;
    public static final Duration DEFAULT_MAX_FUTURE_SKEW = Duration.ofSeconds(5);

    public ArrivalProperties {
        maxAge = maxAge == null ? DEFAULT_MAX_AGE : maxAge;
        maxAccuracyMeters = maxAccuracyMeters <= 0 ? DEFAULT_MAX_ACCURACY_METERS : maxAccuracyMeters;
        maxFutureSkew = maxFutureSkew == null ? DEFAULT_MAX_FUTURE_SKEW : maxFutureSkew;
        if (maxAge.isZero() || maxAge.isNegative()) {
            throw new IllegalArgumentException("platform.arrival.max-age must be positive");
        }
        if (!Double.isFinite(maxAccuracyMeters) || maxAccuracyMeters <= 0) {
            throw new IllegalArgumentException("platform.arrival.max-accuracy-meters must be positive");
        }
        if (maxFutureSkew.isNegative()) {
            throw new IllegalArgumentException("platform.arrival.max-future-skew must not be negative");
        }
    }

    public ArrivalProperties() {
        this(DEFAULT_MAX_AGE, DEFAULT_MAX_ACCURACY_METERS, DEFAULT_MAX_FUTURE_SKEW);
    }
}
