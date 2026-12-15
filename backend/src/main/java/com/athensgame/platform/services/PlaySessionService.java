package com.athensgame.platform.services;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Objects;

import com.athensgame.platform.configurations.ArrivalProperties;
import com.athensgame.platform.entities.PlaySession;
import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.PlaySessionProgress;
import com.athensgame.platform.models.PlaySessionRequests.AnswerFollowUp;
import com.athensgame.platform.models.PlaySessionRequests.VerifyArrival;
import com.athensgame.platform.models.PlaySessionViews.Details;
import com.athensgame.platform.models.PlaySessionViews.FollowUpView;
import com.athensgame.platform.models.PlaySessionViews.LocationView;
import com.athensgame.platform.models.PlaySessionViews.OptionView;
import com.athensgame.platform.models.PlaySessionViews.ThreadView;
import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.models.PreparedGameSnapshot.LocationContent;
import com.athensgame.platform.models.PreparedGameSnapshot.ThreadContent;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.PlaySessionRepository;
import com.athensgame.platform.services.lobby.LobbyStatusResolver;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class PlaySessionService {

    private final PlaySessionRepository sessions;
    private final LobbyStatusResolver statuses;
    private final ArrivalProperties arrivalProperties;
    private final Clock clock;

    @Autowired
    public PlaySessionService(
            PlaySessionRepository sessions,
            LobbyStatusResolver statuses,
            ArrivalProperties arrivalProperties) {
        this(sessions, statuses, arrivalProperties, Clock.systemUTC());
    }

    PlaySessionService(
            PlaySessionRepository sessions,
            LobbyStatusResolver statuses,
            ArrivalProperties arrivalProperties,
            Clock clock) {
        this.sessions = sessions;
        this.statuses = statuses;
        this.arrivalProperties = arrivalProperties;
        this.clock = clock;
    }

    public Details details(Long accountId, Long sessionId) {
        return view(find(accountId, sessionId, false));
    }

    @Transactional
    public Details selectThread(Long accountId, Long sessionId, int position) {
        var session = find(accountId, sessionId, true);
        requireOpen(session);
        var progress = session.progress();
        var thread = session.snapshot().content().threads().stream()
                .filter(item -> item.position() == position && nextLocation(item, progress) != null)
                .findFirst().orElseThrow(() -> new PlatformException(ErrorCode.THREAD_UNAVAILABLE));
        session.progress(new PlaySessionProgress(
                thread.position(), progress.completedLocationIds(), progress.followUpAnswers(), null));
        return view(session);
    }

    @Transactional
    public Details verifyArrival(Long accountId, Long sessionId, VerifyArrival request) {
        var session = find(accountId, sessionId, true);
        requireOpen(session);
        var progress = session.progress();
        if (progress.completedLocationIds().contains(request.locationId())) return view(session);
        var location = currentLocation(session);
        if (location == null || !location.id().equals(request.locationId())) {
            throw new PlatformException(ErrorCode.LOCATION_UNAVAILABLE);
        }
        validateReading(request);
        if (request.latitude() == null || request.longitude() == null
                || !Double.isFinite(request.latitude()) || !Double.isFinite(request.longitude())
                || distanceMeters(location, request.latitude(), request.longitude()) > location.arrivalRadiusMeters()) {
            throw new PlatformException(ErrorCode.ARRIVAL_NOT_VERIFIED);
        }
        var completed = new ArrayList<>(progress.completedLocationIds());
        completed.add(location.id());
        session.progress(new PlaySessionProgress(
                progress.activeThreadPosition(), completed, progress.followUpAnswers(), null));
        return view(session);
    }

    @Transactional
    public Details answerFollowUp(Long accountId, Long sessionId, AnswerFollowUp request) {
        var session = find(accountId, sessionId, true);
        requireOpen(session);
        var progress = session.progress();
        var question = session.snapshot().content().questions().stream()
                .filter(item -> session.snapshot().rules().followUpsEnabled()
                        && item.id().equals(request.questionId())
                        && progress.completedLocationIds().contains(item.locationId()))
                .findFirst().orElseThrow(() -> new PlatformException(ErrorCode.FOLLOW_UP_UNAVAILABLE));
        if (question.answerOptions().stream().noneMatch(option -> option.position() == request.optionPosition())) {
            throw new PlatformException(ErrorCode.FOLLOW_UP_UNAVAILABLE);
        }
        var previous = progress.followUpAnswers().get(question.id());
        if (previous != null && previous != request.optionPosition()) {
            throw new PlatformException(ErrorCode.FOLLOW_UP_ANSWERED);
        }
        var answers = new HashMap<>(progress.followUpAnswers());
        answers.put(question.id(), request.optionPosition());
        session.progress(new PlaySessionProgress(
                progress.activeThreadPosition(), progress.completedLocationIds(), answers, null));
        return view(session);
    }

    @Transactional
    public Details finish(Long accountId, Long sessionId) {
        var session = find(accountId, sessionId, true);
        if (session.progress().finishedAt() != null) return view(session);
        requireOpen(session);
        if (!allLocationsCompleted(session)) throw new PlatformException(ErrorCode.LOCATIONS_INCOMPLETE);
        var progress = session.progress();
        session.progress(new PlaySessionProgress(
                progress.activeThreadPosition(), progress.completedLocationIds(), progress.followUpAnswers(),
                OffsetDateTime.now(clock)));
        session.lobby().status(statuses.of(LobbyStatus.FINISHED));
        return view(session);
    }

    private PlaySession find(Long accountId, Long sessionId, boolean lock) {
        var session = (lock ? sessions.findLockedById(sessionId) : sessions.findById(sessionId))
                .orElseThrow(() -> new PlatformException(ErrorCode.PLAY_SESSION_UNAVAILABLE));
        if (session.snapshot().rules().mode() != GameMode.CITY
                || session.snapshot().participants().stream().noneMatch(member -> member.accountId().equals(accountId))) {
            throw new PlatformException(ErrorCode.PLAY_SESSION_UNAVAILABLE);
        }
        return session;
    }

    private void requireOpen(PlaySession session) {
        if (session.progress().finishedAt() != null || !OffsetDateTime.now(clock).isBefore(session.deadline())) {
            throw new PlatformException(ErrorCode.PLAY_SESSION_CLOSED);
        }
    }

    private boolean allLocationsCompleted(PlaySession session) {
        return session.snapshot().content().threads().stream()
                .allMatch(thread -> nextLocation(thread, session.progress()) == null);
    }

    private LocationContent nextLocation(ThreadContent thread, PlaySessionProgress progress) {
        return thread.locations().stream()
                .filter(location -> !progress.completedLocationIds().contains(location.id()))
                .findFirst().orElse(null);
    }

    private LocationContent currentLocation(PlaySession session) {
        return session.snapshot().content().threads().stream()
                .filter(thread -> thread.position() == session.progress().activeThreadPosition())
                .map(thread -> nextLocation(thread, session.progress()))
                .filter(Objects::nonNull).findFirst().orElse(null);
    }

    private Details view(PlaySession session) {
        var progress = session.progress();
        var content = session.snapshot().content();
        var current = currentLocation(session);
        var threads = content.threads().stream().map(thread -> new ThreadView(
                thread.position(), thread.locations().size(),
                (int) thread.locations().stream()
                        .filter(location -> progress.completedLocationIds().contains(location.id())).count())).toList();
        var locations = content.threads().stream().flatMap(thread -> thread.locations().stream()
                .filter(location -> progress.completedLocationIds().contains(location.id())
                        || current != null && current.id().equals(location.id()))
                .map(location -> {
                    boolean completed = progress.completedLocationIds().contains(location.id());
                    return new LocationView(
                            location.id(),
                            thread.position(),
                            location.position(),
                            location.clue(),
                            completed,
                            completed ? locationExplanation(content, location.id()) : null);
                })).toList();
        var followUps = content.questions().stream()
                .filter(question -> session.snapshot().rules().followUpsEnabled()
                        && progress.completedLocationIds().contains(question.locationId()))
                .map(question -> {
                    var selected = progress.followUpAnswers().get(question.id());
                    var correct = selected == null ? null : question.answerOptions().stream()
                            .filter(option -> option.correct()).findFirst().orElseThrow().position();
                    return new FollowUpView(question.id(), question.locationId(), question.prompt(),
                            question.answerOptions().stream()
                                    .map(option -> new OptionView(option.position(), option.text())).toList(),
                            selected, correct, selected == null ? null : question.explanation());
                }).toList();
        String status = progress.finishedAt() != null ? "finished"
                : !OffsetDateTime.now(clock).isBefore(session.deadline()) ? "expired"
                : allLocationsCompleted(session) ? "completed" : "playing";
        return new Details(session.id(), session.lobby().id(), content.title(), status, session.deadline(),
                session.snapshot().rules().durationMinutes(), progress.activeThreadPosition(),
                current == null ? null : current.id(), threads, locations, followUps);
    }

    private void validateReading(VerifyArrival request) {
        long nowMillis = clock.millis();
        Long timestamp = request.timestamp();
        if (timestamp == null || timestamp <= 0) {
            throw new PlatformException(ErrorCode.LOCATION_READING_STALE);
        }
        long ageMillis = nowMillis - timestamp;
        if (ageMillis > arrivalProperties.maxAge().toMillis()
                || -ageMillis > arrivalProperties.maxFutureSkew().toMillis()) {
            throw new PlatformException(ErrorCode.LOCATION_READING_STALE);
        }
        Double accuracyMeters = request.accuracyMeters();
        if (accuracyMeters == null || !Double.isFinite(accuracyMeters) || accuracyMeters < 0
                || accuracyMeters > arrivalProperties.maxAccuracyMeters()) {
            throw new PlatformException(ErrorCode.LOCATION_ACCURACY_INSUFFICIENT);
        }
    }

    private String locationExplanation(PreparedGameSnapshot content, Long locationId) {
        return content.questions().stream()
                .filter(question -> locationId.equals(question.locationId()))
                .map(PreparedGameSnapshot.QuestionContent::explanation)
                .findFirst()
                .orElse(null);
    }

    private double distanceMeters(LocationContent location, double latitude, double longitude) {
        double latitudeDelta = Math.toRadians(latitude - location.latitude());
        double longitudeDelta = Math.toRadians(longitude - location.longitude());
        double haversine = Math.pow(Math.sin(latitudeDelta / 2), 2)
                + Math.cos(Math.toRadians(location.latitude())) * Math.cos(Math.toRadians(latitude))
                * Math.pow(Math.sin(longitudeDelta / 2), 2);
        return 6_371_000 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
    }
}
