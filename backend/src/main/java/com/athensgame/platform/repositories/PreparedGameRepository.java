package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Optional;

import com.athensgame.platform.entities.PreparedGame;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparedGameRepository extends JpaRepository<PreparedGame, Long> {

    boolean existsByTitle(String title);

    @EntityGraph(attributePaths = "mode")
    List<PreparedGame> findByMode_NameAndAvailableTrueOrderByTitleAscIdAsc(String modeName);

    @Override
    @EntityGraph(attributePaths = "mode")
    Optional<PreparedGame> findById(Long id);

    default Optional<PreparedGame> findWithContentById(Long id) {
        return findById(id).map(game -> {
            game.threads().forEach(thread -> thread.locations().forEach(location -> location.id()));
            game.questions().forEach(question -> {
                if (question.location() != null) {
                    question.location().id();
                }
                question.answerOptions().forEach(option -> option.id());
            });
            return game;
        });
    }
}
