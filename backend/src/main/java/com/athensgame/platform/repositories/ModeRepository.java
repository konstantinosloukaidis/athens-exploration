package com.athensgame.platform.repositories;

import java.util.Optional;
import java.util.UUID;

import com.athensgame.platform.entities.Mode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ModeRepository extends JpaRepository<Mode, UUID> {

    Optional<Mode> findByName(String name);
}
