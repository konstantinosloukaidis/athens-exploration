package com.athensgame.platform.repositories;

import java.util.Optional;

import com.athensgame.platform.entities.LobbyState;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LobbyStateRepository extends JpaRepository<LobbyState, Long> {

    Optional<LobbyState> findByName(String name);
}
