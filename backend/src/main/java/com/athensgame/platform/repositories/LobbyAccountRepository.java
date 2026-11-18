package com.athensgame.platform.repositories;


import com.athensgame.platform.entities.LobbyAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LobbyAccountRepository extends JpaRepository<LobbyAccount, Long> {

    boolean existsByAccountIdAndMode_NameAndActiveTrue(Long accountId, String modeName);

    Optional<LobbyAccount> findByLobbyIdAndAccountId(Long lobbyId, Long accountId);

    Optional<LobbyAccount> findByLobbyIdAndAccountIdAndActiveTrue(Long lobbyId, Long accountId);

    List<LobbyAccount> findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(Long lobbyId);
}
