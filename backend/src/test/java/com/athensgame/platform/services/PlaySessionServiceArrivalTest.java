package com.athensgame.platform.services;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import com.athensgame.platform.configurations.ArrivalProperties;
import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.PlaySession;
import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.PlaySessionRequests.VerifyArrival;
import com.athensgame.platform.models.PlaySessionSnapshot;
import com.athensgame.platform.models.PlaySessionSnapshot.Participant;
import com.athensgame.platform.models.PlaySessionSnapshot.Rules;
import com.athensgame.platform.models.PlaySessionViews.LocationView;
import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.models.PreparedGameSnapshot.AnswerOptionContent;
import com.athensgame.platform.models.PreparedGameSnapshot.CityRules;
import com.athensgame.platform.models.PreparedGameSnapshot.LocationContent;
import com.athensgame.platform.models.PreparedGameSnapshot.QuestionContent;
import com.athensgame.platform.models.PreparedGameSnapshot.ThreadContent;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.PlaySessionRepository;
import com.athensgame.platform.services.lobby.LobbyStatusResolver;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlaySessionServiceArrivalTest {

    private static final Instant NOW = Instant.parse("2026-12-15T20:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);
    private static final long ACCOUNT_ID = 7L;
    private static final long SESSION_ID = 42L;

    @Test
    void verifyArrivalCompletesCurrentLocationAndExposesExplanationOnlyAfterCompletion() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        var initial = service.details(ACCOUNT_ID, SESSION_ID);
        assertThat(initial.locations()).hasSize(1);
        assertThat(initial.locations().get(0).completed()).isFalse();
        assertThat(initial.locations().get(0).explanation()).isNull();

        var updated = service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 15.0, NOW.minusSeconds(5).toEpochMilli()));

        assertThat(updated.status()).isEqualTo("playing");
        assertThat(updated.currentLocationId()).isEqualTo(102L);
        assertThat(updated.locations()).hasSize(2);

        LocationView completed = updated.locations().stream()
                .filter(loc -> loc.id().equals(101L))
                .findFirst()
                .orElseThrow();
        assertThat(completed.completed()).isTrue();
        assertThat(completed.explanation()).isEqualTo("The owl is the messenger's sign.");

        LocationView nextCurrent = updated.locations().stream()
                .filter(loc -> loc.id().equals(102L))
                .findFirst()
                .orElseThrow();
        assertThat(nextCurrent.completed()).isFalse();
        assertThat(nextCurrent.explanation()).isNull();
    }

    @Test
    void verifyArrivalRejectsStaleAndFutureReadings() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 10.0, NOW.minusMillis(15_001).toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_READING_STALE);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 10.0, NOW.plusMillis(5_001).toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_READING_STALE);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 10.0, null)))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_READING_STALE);

        assertThat(session.progress().completedLocationIds()).isEmpty();
    }

    @Test
    void verifyArrivalRejectsMissingAndInaccurateReadings() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, null, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_ACCURACY_INSUFFICIENT);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 50.1, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_ACCURACY_INSUFFICIENT);

        assertThat(session.progress().completedLocationIds()).isEmpty();
    }

    @Test
    void verifyArrivalRejectsOutsideArrivalZone() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9800, 23.7257, 10.0, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.ARRIVAL_NOT_VERIFIED);

        assertThat(session.progress().completedLocationIds()).isEmpty();
    }

    @Test
    void verifyArrivalRejectsInactiveThreadAndLockedFutureLocations() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        // Locked location 2 in active thread 1
        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(102L, 37.9722, 23.7261, 10.0, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_UNAVAILABLE);

        // Inactive thread 2 location 3
        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(103L, 37.9709, 23.7249, 10.0, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.LOCATION_UNAVAILABLE);

        assertThat(session.progress().completedLocationIds()).isEmpty();
    }

    @Test
    void verifyArrivalRejectsExpiredSession() {
        var session = activeSession(NOW.minusSeconds(1));
        var service = serviceWith(session);

        assertThatThrownBy(() -> service.verifyArrival(
                ACCOUNT_ID,
                SESSION_ID,
                new VerifyArrival(101L, 37.9715, 23.7257, 10.0, NOW.toEpochMilli())))
                .isInstanceOf(PlatformException.class)
                .extracting(ex -> ((PlatformException) ex).code())
                .isEqualTo(ErrorCode.PLAY_SESSION_CLOSED);
    }

    @Test
    void verifyArrivalIsIdempotentAndDoesNotAutoFinishOnThirdLocation() {
        var session = activeSession(NOW.plusSeconds(1800));
        var service = serviceWith(session);

        long ts = NOW.toEpochMilli();
        service.verifyArrival(ACCOUNT_ID, SESSION_ID, new VerifyArrival(101L, 37.9715, 23.7257, 12.0, ts));
        var duplicate = service.verifyArrival(
                ACCOUNT_ID, SESSION_ID, new VerifyArrival(101L, 37.9715, 23.7257, 12.0, ts));
        assertThat(duplicate.locations().stream().filter(LocationView::completed).count()).isEqualTo(1);

        service.verifyArrival(ACCOUNT_ID, SESSION_ID, new VerifyArrival(102L, 37.9722, 23.7261, 12.0, ts));
        service.selectThread(ACCOUNT_ID, SESSION_ID, 2);
        var allCompleted = service.verifyArrival(
                ACCOUNT_ID, SESSION_ID, new VerifyArrival(103L, 37.9709, 23.7249, 12.0, ts));

        assertThat(allCompleted.status()).isEqualTo("completed");
        assertThat(allCompleted.currentLocationId()).isNull();
        assertThat(allCompleted.locations()).hasSize(3);
        assertThat(allCompleted.locations()).allMatch(loc -> loc.completed() && loc.explanation() != null);
    }

    private PlaySessionService serviceWith(PlaySession session) {
        PlaySessionRepository repository = Mockito.mock(PlaySessionRepository.class);
        Mockito.when(repository.findById(SESSION_ID)).thenReturn(Optional.of(session));
        Mockito.when(repository.findLockedById(SESSION_ID)).thenReturn(Optional.of(session));
        LobbyStatusResolver resolver = Mockito.mock(LobbyStatusResolver.class);
        return new PlaySessionService(repository, resolver, new ArrivalProperties(), CLOCK);
    }

    private PlaySession activeSession(Instant deadline) {
        Lobby lobby = Mockito.mock(Lobby.class);
        Mockito.when(lobby.id()).thenReturn(99L);

        var loc1 = new LocationContent(101L, 1, 37.9715, 23.7257, 50, "Clue 1", true);
        var loc2 = new LocationContent(102L, 2, 37.9722, 23.7261, 50, "Clue 2", true);
        var loc3 = new LocationContent(103L, 1, 37.9709, 23.7249, 50, "Clue 3", true);

        var q1 = new QuestionContent(
                201L, 1, 101L, "Q1", "Owl", "The owl is the messenger's sign.", "fixture",
                List.of(new AnswerOptionContent(1, "Owl", true), new AnswerOptionContent(2, "Hawk", false)));
        var q2 = new QuestionContent(
                202L, 2, 102L, "Q2", "Bronze", "The clue names a bronze mark.", "fixture",
                List.of(new AnswerOptionContent(1, "Bronze", true), new AnswerOptionContent(2, "Gold", false)));
        var q3 = new QuestionContent(
                203L, 3, 103L, "Q3", "A ship", "The painted ship points the way.", "fixture",
                List.of(new AnswerOptionContent(1, "A ship", true), new AnswerOptionContent(2, "A horse", false)));

        var content = new PreparedGameSnapshot(
                1L, 1, GameMode.CITY, "The Marble Messenger", "Description",
                new PreparedGameSnapshot.Rules(
                        GameMode.CITY, 30, 2,
                        new CityRules(2, List.of(2, 1), 1, true, 1, 2), null),
                List.of(new ThreadContent(1, List.of(loc1, loc2)), new ThreadContent(2, List.of(loc3))),
                List.of(q1, q2, q3));

        var snapshot = new PlaySessionSnapshot(
                1L, 1, content,
                new Rules(GameMode.CITY, 2, true, 30),
                List.of(new Participant(ACCOUNT_ID, true, true, 1)));

        return new PlaySession(
                lobby,
                snapshot,
                OffsetDateTime.ofInstant(NOW.minusSeconds(60), ZoneOffset.UTC),
                OffsetDateTime.ofInstant(deadline, ZoneOffset.UTC));
    }
}
