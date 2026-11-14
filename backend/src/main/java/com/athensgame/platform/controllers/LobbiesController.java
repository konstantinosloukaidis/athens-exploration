package com.athensgame.platform.controllers;

import java.util.List;
import java.util.Locale;

import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.LobbySummary;
import com.athensgame.platform.services.LobbyService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/lobbies")
public class LobbiesController {

    private final LobbyService lobbies;

    public LobbiesController(LobbyService lobbies) {
        this.lobbies = lobbies;
    }

    @GetMapping
    List<LobbySummary> myLobbies(
            @AuthenticationPrincipal AccountUserDetails account,
            @RequestParam(required = false) String mode) {
        if (mode == null || mode.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "mode must be city or museum");
        }
        GameMode selectedMode;
        try {
            selectedMode = GameMode.valueOf(mode.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "mode must be city or museum");
        }
        return lobbies.findMyLobbies(account.id(), selectedMode);
    }
}
