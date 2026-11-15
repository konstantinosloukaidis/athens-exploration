package com.athensgame.platform.repositories;


import com.athensgame.platform.entities.LobbyMembership;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LobbyMembershipRepository extends JpaRepository<LobbyMembership, Long> {

    boolean existsByAccountIdAndMode_NameAndActiveTrue(Long accountId, String modeName);

    Optional<LobbyMembership> findByLobbyIdAndAccountId(Long lobbyId, Long accountId);

    Optional<LobbyMembership> findByLobbyIdAndAccountIdAndActiveTrue(Long lobbyId, Long accountId);

    List<LobbyMembership> findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(Long lobbyId);
}
