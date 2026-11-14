package com.athensgame.platform.services.lobby;

import com.athensgame.platform.entities.LobbyState;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.LobbyStateRepository;
import org.springframework.stereotype.Component;

@Component
public class LobbyStatusResolver {

    private final LobbyStateRepository states;

    public LobbyStatusResolver(LobbyStateRepository states) {
        this.states = states;
    }

    public LobbyState of(LobbyStatus status) {
        return states.findByName(status.name())
                .orElseThrow(() -> new IllegalStateException("Lobby status " + status + " is missing"));
    }
}
