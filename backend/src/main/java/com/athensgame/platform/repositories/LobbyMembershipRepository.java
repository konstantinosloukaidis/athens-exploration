package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.models.GameMode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LobbyMembershipRepository extends JpaRepository<LobbyMembership, UUID> {

    boolean existsByAccountIdAndModeAndActiveTrue(UUID accountId, GameMode mode);
}
