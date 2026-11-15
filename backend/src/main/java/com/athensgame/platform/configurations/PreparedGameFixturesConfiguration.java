package com.athensgame.platform.configurations;

import java.util.List;

import com.athensgame.platform.entities.Mode;
import com.athensgame.platform.entities.PreparedAnswerOption;
import com.athensgame.platform.entities.PreparedGame;
import com.athensgame.platform.entities.PreparedLocation;
import com.athensgame.platform.entities.PreparedQuestion;
import com.athensgame.platform.entities.PreparedThread;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.ModeRepository;
import com.athensgame.platform.repositories.PreparedGameRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.transaction.annotation.Transactional;

@Configuration(proxyBeanMethods = false)
@Profile("local & prepared-game-fixtures & !prod & !production")
public class PreparedGameFixturesConfiguration {

    @Bean
    ApplicationRunner preparedGameFixtureInitializer(
            PreparedGameRepository games, ModeRepository modes) {
        return new FixtureRunner(games, modes);
    }

    private static class FixtureRunner implements ApplicationRunner {

        private static final Logger log = LoggerFactory.getLogger(FixtureRunner.class);
        private static final String CITY_TITLE = "The Marble Messenger";
        private static final String MUSEUM_TITLE = "The Archivist's Cabinet";

        private final PreparedGameRepository games;
        private final ModeRepository modes;

        FixtureRunner(PreparedGameRepository games, ModeRepository modes) {
            this.games = games;
            this.modes = modes;
        }

        @Override
        @Transactional
        public void run(ApplicationArguments arguments) {
            Mode city = modes.findByName(GameMode.CITY.name())
                    .orElseThrow(() -> new IllegalStateException("Game mode CITY is missing"));
            Mode museum = modes.findByName(GameMode.MUSEUM.name())
                    .orElseThrow(() -> new IllegalStateException("Game mode MUSEUM is missing"));
            seedCity(city);
            seedMuseum(museum);
        }

        private void seedCity(Mode mode) {
            if (games.existsByTitle(CITY_TITLE)) {
                log.info("Skipping existing prepared City game {} without changing content", CITY_TITLE);
                return;
            }
            PreparedGame game = new PreparedGame(
                    1, mode, CITY_TITLE,
                    "Follow a fictional courier through three clues in ancient Athens.",
                    true, true);

            var first = thread(game, 1);
            var firstLocation = location(first, 1, 37.9715, 23.7257,
                    "Look for a carved owl near the old stone steps.");
            var secondLocation = location(first, 2, 37.9722, 23.7261,
                    "The messenger left a bronze mark beside a shaded arch.");
            var second = thread(game, 2);
            var thirdLocation = location(second, 1, 37.9709, 23.7249,
                    "A painted ship points toward the final meeting place.");
            addQuestion(game, firstLocation, 1,
                    "Which bird marks the courier's first stop?",
                    "Owl", "The owl is the messenger's sign.");
            addQuestion(game, secondLocation, 2,
                    "What material marks the second stop?",
                    "Bronze", "The clue names a bronze mark.");
            addQuestion(game, thirdLocation, 3,
                    "What points to the meeting place?",
                    "A ship", "The painted ship points the way.");
            games.saveAndFlush(game);
            log.info("Created complete fictional demo City game {}", game.id());
        }

        private void seedMuseum(Mode mode) {
            if (games.existsByTitle(MUSEUM_TITLE)) {
                log.info("Skipping existing prepared Museum game {} without changing content", MUSEUM_TITLE);
                return;
            }
            PreparedGame game = new PreparedGame(
                    1, mode, MUSEUM_TITLE,
                    "Solve five fictional questions about objects in a museum collection.",
                    true, true);
            addMuseumQuestion(game, 1, "Which material is named in the cabinet label?", "Clay");
            addMuseumQuestion(game, 2, "What color is the fictional seal?", "Blue");
            addMuseumQuestion(game, 3, "Which symbol appears on the invented coin?", "A star");
            addMuseumQuestion(game, 4, "What is the scroll tied with?", "A red cord");
            addMuseumQuestion(game, 5, "Which animal decorates the fictional cup?", "A dolphin");
            games.saveAndFlush(game);
            log.info("Created complete fictional demo Museum game {}", game.id());
        }

        private static PreparedThread thread(PreparedGame game, int position) {
            var thread = new PreparedThread(game, position);
            game.addThread(thread);
            return thread;
        }

        private static PreparedLocation location(
                PreparedThread thread, int position, double latitude, double longitude, String clue) {
            var location = new PreparedLocation(
                    thread, position, latitude, longitude, 35, clue, false);
            thread.addLocation(location);
            return location;
        }

        private static void addQuestion(
                PreparedGame game, PreparedLocation location, int position,
                String prompt, String answer, String explanation) {
            var question = question(game, location, position, prompt, answer, explanation);
            addOptions(question, answer, "Stone", "Wood");
        }

        private static void addMuseumQuestion(
                PreparedGame game, int position, String prompt, String answer) {
            var question = question(game, null, position, prompt, answer,
                    "This detail is stated in the fictional collection note.");
            addOptions(question, answer, "Gold", "Glass");
        }

        private static PreparedQuestion question(
                PreparedGame game, PreparedLocation location, int position,
                String prompt, String answer, String explanation) {
            var question = new PreparedQuestion(
                    game, location, position, prompt, answer, explanation,
                    "Fictional demo content created for Story 2.2.");
            game.addQuestion(question);
            return question;
        }

        private static void addOptions(
                PreparedQuestion question, String answer, String other, String third) {
            List.of(
                    new PreparedAnswerOption(question, 1, answer, true),
                    new PreparedAnswerOption(question, 2, other, false),
                    new PreparedAnswerOption(question, 3, third, false))
                    .forEach(question::addAnswerOption);
        }
    }
}
