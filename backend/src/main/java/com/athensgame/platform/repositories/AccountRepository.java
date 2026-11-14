package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.entities.Account;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    @EntityGraph(attributePaths = "roles.role")
    Optional<Account> findByEmail(String email);

    @EntityGraph(attributePaths = "roles.role")
    List<Account> findAllByOrderByEmailAsc();
}
