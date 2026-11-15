package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Optional;

import com.athensgame.platform.entities.Lobby;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface LobbyRepository extends JpaRepository<Lobby, Long> {

    boolean existsByTitle(String title);

    @EntityGraph(attributePaths = {"memberships", "mode", "status"})
    List<Lobby> findDistinctByMembershipsAccountIdAndMembershipsActiveTrueAndMode_NameOrderByCreatedAtDescIdAsc(
            Long accountId, String modeName);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select lobby from Lobby lobby where lobby.id = :id")
    Optional<Lobby> findByIdForUpdate(@Param("id") Long id);

    @Query("select lobby.id from Lobby lobby where lobby.invitationToken = :invitationToken and lobby.active = true")
    Optional<Long> findLobbyIdByInvitationToken(@Param("invitationToken") String invitationToken);
}
