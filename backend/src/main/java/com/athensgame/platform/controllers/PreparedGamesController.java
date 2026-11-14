package com.athensgame.platform.controllers;

import java.util.List;
import java.util.UUID;

import com.athensgame.platform.models.PreparedGameDetails;
import com.athensgame.platform.models.PreparedGameSummary;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.services.PreparedGameService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/games")
public class PreparedGamesController {

    private final PreparedGameService games;

    public PreparedGamesController(PreparedGameService games) {
        this.games = games;
    }

    @GetMapping
    List<PreparedGameSummary> availableGames(@RequestParam GameMode mode) {
        return games.findAvailable(mode);
    }

    @GetMapping("/{id}")
    PreparedGameDetails gameDetails(@PathVariable UUID id) {
        return games.findAvailable(id);
    }
}
