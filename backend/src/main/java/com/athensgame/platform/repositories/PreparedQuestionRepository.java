package com.athensgame.platform.repositories;

import java.util.UUID;

import com.athensgame.platform.entities.PreparedQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PreparedQuestionRepository extends JpaRepository<PreparedQuestion, UUID> {
}
