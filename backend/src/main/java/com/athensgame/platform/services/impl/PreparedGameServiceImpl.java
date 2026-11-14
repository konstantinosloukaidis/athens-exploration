package com.athensgame.platform.services.impl;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import com.athensgame.platform.entities.PreparedGame;
import com.athensgame.platform.entities.PreparedQuestion;
import com.athensgame.platform.models.PreparedBilingualText;
import com.athensgame.platform.models.PreparedCitySettings;
import com.athensgame.platform.models.PreparedGameDetails;
import com.athensgame.platform.models.PreparedGameSettings;
import com.athensgame.platform.models.PreparedGameSnapshot;
import com.athensgame.platform.models.PreparedGameSummary;
import com.athensgame.platform.models.PreparedMuseumSettings;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.PreparedGameRepository;
import com.athensgame.platform.services.PreparedGameService;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class PreparedGameServiceImpl implements PreparedGameService {

    private static final String UNAVAILABLE = "Game unavailable";

    private final PreparedGameRepository games;
    private final boolean production;

    public PreparedGameServiceImpl(PreparedGameRepository games, Environment environment) {
        this.games = games;
        this.production = environment.acceptsProfiles(Profiles.of("prod", "production"));
    }

    @Override
    public List<PreparedGameSummary> findAvailable(GameMode mode) {
        return games.findByMode_NameAndAvailableTrueOrderByTitleEnAscIdAsc(mode.name()).stream()
                .filter(this::selectable)
                .map(PreparedGameServiceImpl::summary)
                .toList();
    }

    @Override
    public PreparedGameDetails findAvailable(UUID gameId) {
        PreparedGame game = games.findWithContentById(gameId)
                .filter(this::selectable)
                .orElseThrow(() -> unavailable());
        return details(game);
    }

    @Override
    public PreparedGame requireAvailable(UUID gameId, int version) {
        PreparedGame game = games.findWithContentById(gameId)
                .orElseThrow(PreparedGameServiceImpl::unavailable);
        if (game.version() != version || !selectable(game)) {
            throw unavailable();
        }
        return game;
    }

    @Override
    public PreparedGameSnapshot freezeAvailable(UUID gameId, int version) {
        PreparedGame game = requireAvailable(gameId, version);
        var threads = game.threads().stream()
                .map(thread -> new PreparedGameSnapshot.ThreadContent(
                        thread.position(),
                        thread.locations().stream()
                                .map(location -> new PreparedGameSnapshot.LocationContent(
                                        location.id(), location.position(), location.latitude(), location.longitude(),
                                        location.arrivalRadiusMeters(), location.clueEn(), location.clueEl(),
                                        location.siteValidated()))
                                .toList()))
                .toList();
        var questions = game.questions().stream().map(PreparedGameServiceImpl::questionSnapshot).toList();
        return new PreparedGameSnapshot(
                game.id(), game.version(), game.mode(), game.titleEn(), game.titleEl(),
                game.descriptionEn(), game.descriptionEl(), rules(game), threads, questions);
    }

    private boolean selectable(PreparedGame game) {
        return game.available() && game.isComplete() && !(production && game.demo());
    }

    private static PreparedGameSummary summary(PreparedGame game) {
        return new PreparedGameSummary(
                game.id(), game.version(), modeName(game), title(game), description(game), game.demo(), settings(game));
    }

    private static PreparedGameDetails details(PreparedGame game) {
        return new PreparedGameDetails(
                game.id(), game.version(), modeName(game), title(game), description(game), game.demo(), settings(game));
    }

    private static String modeName(PreparedGame game) {
        return game.mode().name().toLowerCase(Locale.ROOT);
    }

    private static PreparedBilingualText title(PreparedGame game) {
        return new PreparedBilingualText(game.titleEn(), game.titleEl());
    }

    private static PreparedBilingualText description(PreparedGame game) {
        return new PreparedBilingualText(game.descriptionEn(), game.descriptionEl());
    }

    private static PreparedGameSettings settings(PreparedGame game) {
        return switch (game.mode()) {
            case CITY -> new PreparedCitySettings(30, 2, 2, List.of(2, 1), 1, true, 1, 2);
            case MUSEUM -> new PreparedMuseumSettings(30, 2, 5, 2, 1);
        };
    }

    private static PreparedGameSnapshot.Rules rules(PreparedGame game) {
        return switch (game.mode()) {
            case CITY -> new PreparedGameSnapshot.Rules(
                    GameMode.CITY, 30, 2,
                    new PreparedGameSnapshot.CityRules(2, List.of(2, 1), 1, true, 1, 2),
                    null);
            case MUSEUM -> new PreparedGameSnapshot.Rules(
                    GameMode.MUSEUM, 30, 2, null,
                    new PreparedGameSnapshot.MuseumRules(5, 2, 1));
        };
    }

    private static PreparedGameSnapshot.QuestionContent questionSnapshot(PreparedQuestion question) {
        return new PreparedGameSnapshot.QuestionContent(
                question.id(), question.position(),
                question.location() == null ? null : question.location().id(),
                question.promptEn(), question.promptEl(), question.answerEn(), question.answerEl(),
                question.explanationEn(), question.explanationEl(), question.provenanceEn(), question.provenanceEl(),
                question.answerOptions().stream()
                        .map(option -> new PreparedGameSnapshot.AnswerOptionContent(
                                option.position(), option.textEn(), option.textEl(), option.correct()))
                        .toList());
    }

    private static ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, UNAVAILABLE);
    }
}
