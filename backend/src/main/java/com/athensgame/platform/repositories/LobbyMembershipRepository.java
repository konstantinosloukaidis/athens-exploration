package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.LobbyMembership;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LobbyMembershipRepository extends JpaRepository<LobbyMembership, UUID> {

    boolean existsByAccountIdAndMode_NameAndActiveTrue(UUID accountId, String modeName);

    Optional<LobbyMembership> findByLobbyIdAndAccountId(UUID lobbyId, UUID accountId);

    Optional<LobbyMembership> findByLobbyIdAndAccountIdAndActiveTrue(UUID lobbyId, UUID accountId);

    List<LobbyMembership> findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(UUID lobbyId);
}
