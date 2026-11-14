package com.athensgame.platform.controllers;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import com.athensgame.platform.models.PreparedGameDetails;
import com.athensgame.platform.models.PreparedGameSummary;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.services.PreparedGameService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/games")
public class PreparedGamesController {

    private final PreparedGameService games;

    public PreparedGamesController(PreparedGameService games) {
        this.games = games;
    }

    @GetMapping
    List<PreparedGameSummary> availableGames(@RequestParam(required = false) String mode) {
        if (mode == null || mode.isBlank()) {
            throw invalidMode();
        }
        GameMode selectedMode;
        try {
            selectedMode = GameMode.valueOf(mode.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw invalidMode();
        }
        return games.findAvailable(selectedMode);
    }

    @GetMapping("/{id}")
    PreparedGameDetails gameDetails(@PathVariable UUID id) {
        return games.findAvailable(id);
    }

    private static ResponseStatusException invalidMode() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "mode must be city or museum");
    }
}
