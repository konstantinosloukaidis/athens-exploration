package com.athensgame.platform.repositories;

import java.util.Optional;

import com.athensgame.platform.entities.PlaySession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface PlaySessionRepository extends JpaRepository<PlaySession, Long> {

    Optional<PlaySession> findByLobbyId(Long lobbyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select session from PlaySession session where session.id = :id")
    Optional<PlaySession> findLockedById(Long id);
}
