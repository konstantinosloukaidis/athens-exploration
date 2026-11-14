package com.athensgame.platform.controllers;

import java.util.UUID;

import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.services.LobbyLifecycleService;
import com.athensgame.platform.models.LobbyLifecycleRequests.CreateLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.JoinLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.SetReadiness;
import com.athensgame.platform.models.LobbyLifecycleRequests.StartLobby;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lobbies")
public class LobbyLifecycleController {

    private final LobbyLifecycleService lifecycle;

    public LobbyLifecycleController(LobbyLifecycleService lifecycle) {
        this.lifecycle = lifecycle;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    LobbyDetails create(
            @AuthenticationPrincipal AccountUserDetails account, @Valid @RequestBody CreateLobby request) {
        return lifecycle.create(account.id(), request);
    }

    @GetMapping("/{lobbyId}")
    LobbyDetails details(@AuthenticationPrincipal AccountUserDetails account, @PathVariable UUID lobbyId) {
        return lifecycle.details(account.id(), lobbyId);
    }

    @GetMapping("/{lobbyId}/invitation")
    InvitationDetails invitation(@AuthenticationPrincipal AccountUserDetails account, @PathVariable UUID lobbyId) {
        return lifecycle.invitation(account.id(), lobbyId);
    }

    @PostMapping("/join")
    LobbyDetails join(
            @AuthenticationPrincipal AccountUserDetails account, @Valid @RequestBody JoinLobby request) {
        return lifecycle.join(account.id(), request);
    }

    @PutMapping("/{lobbyId}/readiness")
    LobbyDetails readiness(
            @AuthenticationPrincipal AccountUserDetails account,
            @PathVariable UUID lobbyId,
            @Valid @RequestBody SetReadiness request) {
        return lifecycle.readiness(account.id(), lobbyId, request);
    }

    @PostMapping("/{lobbyId}/start")
    LobbyDetails start(
            @AuthenticationPrincipal AccountUserDetails account,
            @PathVariable UUID lobbyId,
            @RequestBody(required = false) StartLobby request) {
        return lifecycle.start(account.id(), lobbyId);
    }
}
