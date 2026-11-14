package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.entities.PreparedGame;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparedGameRepository extends JpaRepository<PreparedGame, UUID> {

    @EntityGraph(attributePaths = "mode")
    List<PreparedGame> findByMode_NameAndAvailableTrueOrderByTitleEnAscIdAsc(String modeName);

    @Override
    @EntityGraph(attributePaths = "mode")
    Optional<PreparedGame> findById(UUID id);

    default Optional<PreparedGame> findWithContentById(UUID id) {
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
