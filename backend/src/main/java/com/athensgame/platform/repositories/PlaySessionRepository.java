package com.athensgame.platform.repositories;

import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.entities.PlaySession;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlaySessionRepository extends JpaRepository<PlaySession, UUID> {

    Optional<PlaySession> findByLobbyId(UUID lobbyId);
}
