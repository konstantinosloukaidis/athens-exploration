package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.PreparedAnswerOption;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparedAnswerOptionRepository extends JpaRepository<PreparedAnswerOption, UUID> {
}
