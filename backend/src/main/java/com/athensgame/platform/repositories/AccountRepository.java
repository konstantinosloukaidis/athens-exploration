package com.athensgame.platform.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.entities.Account;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    @EntityGraph(attributePaths = "roles.role")
    Optional<Account> findByEmail(String email);

    @EntityGraph(attributePaths = "roles.role")
    List<Account> findAllByOrderByEmailAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from Account account where account.id = :id")
    Optional<Account> findByIdForUpdate(@Param("id") UUID id);
}
