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
                    CITY_ID, 1, mode, "The Marble Messenger", "Ο Μαρμάρινος Αγγελιοφόρος",
                    "Follow a fictional courier through three clues in ancient Athens.",
                    "Ακολουθήστε έναν φανταστικό αγγελιοφόρο σε τρία στοιχεία στην αρχαία Αθήνα.",
                    true, true);

            var first = thread(game, 1);
            var firstLocation = location(first, 1, 37.9715, 23.7257,
                    "Look for a carved owl near the old stone steps.",
                    "Αναζητήστε μια σκαλιστή κουκουβάγια κοντά στα παλιά πέτρινα σκαλιά.");
            var secondLocation = location(first, 2, 37.9722, 23.7261,
                    "The messenger left a bronze mark beside a shaded arch.",
                    "Ο αγγελιοφόρος άφησε ένα χάλκινο σημάδι δίπλα σε μια σκιερή αψίδα.");
            var second = thread(game, 2);
            var thirdLocation = location(second, 1, 37.9709, 23.7249,
                    "A painted ship points toward the final meeting place.",
                    "Ένα ζωγραφισμένο πλοίο δείχνει το τελευταίο σημείο συνάντησης.");
            addQuestion(game, firstLocation, 1,
                    "Which bird marks the courier's first stop?", "Ποιο πουλί σηματοδοτεί την πρώτη στάση του αγγελιοφόρου;",
                    "Owl", "Κουκουβάγια", "The owl is the messenger's sign.", "Η κουκουβάγια είναι το σημάδι του αγγελιοφόρου.");
            addQuestion(game, secondLocation, 2,
                    "What material marks the second stop?", "Ποιο υλικό σηματοδοτεί τη δεύτερη στάση;",
                    "Bronze", "Χαλκός", "The clue names a bronze mark.", "Το στοιχείο αναφέρει ένα χάλκινο σημάδι.");
            addQuestion(game, thirdLocation, 3,
                    "What points to the meeting place?", "Τι δείχνει το σημείο συνάντησης;",
                    "A ship", "Ένα πλοίο", "The painted ship points the way.", "Το ζωγραφισμένο πλοίο δείχνει τον δρόμο.");
            games.saveAndFlush(game);
            log.info("Created complete fictional demo City game {}", CITY_ID);
        }

        private void seedMuseum(Mode mode) {
            if (games.existsById(MUSEUM_ID)) {
                log.info("Skipping existing prepared Museum game {} without changing content", MUSEUM_ID);
                return;
            }
            PreparedGame game = new PreparedGame(
                    MUSEUM_ID, 1, mode, "The Archivist's Cabinet", "Το Ερμάριο του Αρχειονόμου",
                    "Solve five fictional questions about objects in a museum collection.",
                    "Λύστε πέντε φανταστικές ερωτήσεις για αντικείμενα μιας μουσειακής συλλογής.",
                    true, true);
            addMuseumQuestion(game, 1, "Which material is named in the cabinet label?",
                    "Ποιο υλικό αναφέρεται στην ετικέτα του ερμαρίου;", "Clay", "Πηλός");
            addMuseumQuestion(game, 2, "What color is the fictional seal?",
                    "Τι χρώμα έχει η φανταστική σφραγίδα;", "Blue", "Μπλε");
            addMuseumQuestion(game, 3, "Which symbol appears on the invented coin?",
                    "Ποιο σύμβολο εμφανίζεται στο φανταστικό νόμισμα;", "A star", "Ένα αστέρι");
            addMuseumQuestion(game, 4, "What is the scroll tied with?",
                    "Με τι είναι δεμένος ο πάπυρος;", "A red cord", "Ένα κόκκινο κορδόνι");
            addMuseumQuestion(game, 5, "Which animal decorates the fictional cup?",
                    "Ποιο ζώο διακοσμεί το φανταστικό κύπελλο;", "A dolphin", "Ένα δελφίνι");
            games.saveAndFlush(game);
            log.info("Created complete fictional demo Museum game {}", MUSEUM_ID);
        }

        private static PreparedThread thread(PreparedGame game, int position) {
            var thread = new PreparedThread(UUID.randomUUID(), game, position);
            game.addThread(thread);
            return thread;
        }

        private static PreparedLocation location(
                PreparedThread thread, int position, double latitude, double longitude, String clueEn, String clueEl) {
            var location = new PreparedLocation(
                    UUID.randomUUID(), thread, position, latitude, longitude, 35, clueEn, clueEl, false);
            thread.addLocation(location);
            return location;
        }

        private static void addQuestion(
                PreparedGame game, PreparedLocation location, int position,
                String promptEn, String promptEl, String answerEn, String answerEl,
                String explanationEn, String explanationEl) {
            var question = question(game, location, position, promptEn, promptEl, answerEn, answerEl,
                    explanationEn, explanationEl);
            addOptions(question, answerEn, answerEl, "Stone", "Πέτρα", "Wood", "Ξύλο");
        }

        private static void addMuseumQuestion(
                PreparedGame game, int position, String promptEn, String promptEl, String answerEn, String answerEl) {
            var question = question(game, null, position, promptEn, promptEl, answerEn, answerEl,
                    "This detail is stated in the fictional collection note.",
                    "Αυτή η λεπτομέρεια αναφέρεται στη φανταστική σημείωση της συλλογής.");
            addOptions(question, answerEn, answerEl, "Gold", "Χρυσός", "Glass", "Γυαλί");
        }

        private static PreparedQuestion question(
                PreparedGame game, PreparedLocation location, int position,
                String promptEn, String promptEl, String answerEn, String answerEl,
                String explanationEn, String explanationEl) {
            var question = new PreparedQuestion(
                    UUID.randomUUID(), game, location, position, promptEn, promptEl, answerEn, answerEl,
                    explanationEn, explanationEl,
                    "Fictional demo content created for Story 2.2.",
                    "Φανταστικό δοκιμαστικό περιεχόμενο για την Ιστορία 2.2.");
            game.addQuestion(question);
            return question;
        }

        private static void addOptions(
                PreparedQuestion question, String answerEn, String answerEl,
                String otherEn, String otherEl, String thirdEn, String thirdEl) {
            List.of(
                    new PreparedAnswerOption(UUID.randomUUID(), question, 1, answerEn, answerEl, true),
                    new PreparedAnswerOption(UUID.randomUUID(), question, 2, otherEn, otherEl, false),
                    new PreparedAnswerOption(UUID.randomUUID(), question, 3, thirdEn, thirdEl, false))
                    .forEach(question::addAnswerOption);
        }
    }
}
