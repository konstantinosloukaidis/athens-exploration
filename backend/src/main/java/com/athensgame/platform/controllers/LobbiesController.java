package com.athensgame.platform.controllers;

import java.util.List;

import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.LobbySummary;
import com.athensgame.platform.services.LobbyService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
            @RequestParam GameMode mode) {
        return lobbies.findMyLobbies(account.id(), mode);
    }
}
