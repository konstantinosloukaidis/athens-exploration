package com.athensgame.platform.repositories;

import java.util.Optional;

import com.athensgame.platform.entities.PlaySession;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlaySessionRepository extends JpaRepository<PlaySession, Long> {

    Optional<PlaySession> findByLobbyId(Long lobbyId);
}
