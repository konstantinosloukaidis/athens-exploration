package com.athensgame.platform.configurations;

import java.util.List;
import java.util.UUID;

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
        private static final UUID CITY_ID = UUID.fromString("30000000-0000-0000-0000-000000000001");
        private static final UUID MUSEUM_ID = UUID.fromString("30000000-0000-0000-0000-000000000002");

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
            if (games.existsById(CITY_ID)) {
                log.info("Skipping existing prepared City game {} without changing content", CITY_ID);
                return;
            }
            PreparedGame game = new PreparedGame(
                    CITY_ID, 1, mode, "The Marble Messenger",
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
            log.info("Created complete fictional demo City game {}", CITY_ID);
        }

        private void seedMuseum(Mode mode) {
            if (games.existsById(MUSEUM_ID)) {
                log.info("Skipping existing prepared Museum game {} without changing content", MUSEUM_ID);
                return;
            }
            PreparedGame game = new PreparedGame(
                    MUSEUM_ID, 1, mode, "The Archivist's Cabinet",
                    "Solve five fictional questions about objects in a museum collection.",
                    true, true);
            addMuseumQuestion(game, 1, "Which material is named in the cabinet label?", "Clay");
            addMuseumQuestion(game, 2, "What color is the fictional seal?", "Blue");
            addMuseumQuestion(game, 3, "Which symbol appears on the invented coin?", "A star");
            addMuseumQuestion(game, 4, "What is the scroll tied with?", "A red cord");
            addMuseumQuestion(game, 5, "Which animal decorates the fictional cup?", "A dolphin");
            games.saveAndFlush(game);
            log.info("Created complete fictional demo Museum game {}", MUSEUM_ID);
        }

        private static PreparedThread thread(PreparedGame game, int position) {
            var thread = new PreparedThread(UUID.randomUUID(), game, position);
            game.addThread(thread);
            return thread;
        }

        private static PreparedLocation location(
                PreparedThread thread, int position, double latitude, double longitude, String clue) {
            var location = new PreparedLocation(
                    UUID.randomUUID(), thread, position, latitude, longitude, 35, clue, false);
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
                    UUID.randomUUID(), game, location, position, prompt, answer, explanation,
                    "Fictional demo content created for Story 2.2.");
            game.addQuestion(question);
            return question;
        }

        private static void addOptions(
                PreparedQuestion question, String answer, String other, String third) {
            List.of(
                    new PreparedAnswerOption(UUID.randomUUID(), question, 1, answer, true),
                    new PreparedAnswerOption(UUID.randomUUID(), question, 2, other, false),
                    new PreparedAnswerOption(UUID.randomUUID(), question, 3, third, false))
                    .forEach(question::addAnswerOption);
        }
    }
}
