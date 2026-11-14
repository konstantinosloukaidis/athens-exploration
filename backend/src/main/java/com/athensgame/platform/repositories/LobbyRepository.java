package com.athensgame.platform.repositories;

import java.util.List;
import java.util.UUID;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.models.GameMode;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LobbyRepository extends JpaRepository<Lobby, UUID> {

    @EntityGraph(attributePaths = "memberships")
    List<Lobby> findDistinctByMembershipsAccountIdAndMembershipsActiveTrueAndModeOrderByCreatedAtDescIdAsc(
            UUID accountId, GameMode mode);
}
