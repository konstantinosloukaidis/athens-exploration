package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.PreparedLocation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparedLocationRepository extends JpaRepository<PreparedLocation, UUID> {
}
