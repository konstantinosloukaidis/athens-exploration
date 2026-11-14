package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.LobbyMembership;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LobbyMembershipRepository extends JpaRepository<LobbyMembership, UUID> {

    boolean existsByAccountIdAndMode_NameAndActiveTrue(UUID accountId, String modeName);
}
