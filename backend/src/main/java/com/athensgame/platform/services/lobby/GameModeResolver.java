package com.athensgame.platform.services.lobby;

import com.athensgame.platform.entities.Mode;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.ModeRepository;
import org.springframework.stereotype.Component;

@Component
public class GameModeResolver {

    private final ModeRepository modes;

    public GameModeResolver(ModeRepository modes) {
        this.modes = modes;
    }

    public Mode of(GameMode mode) {
        return modes.findByName(mode.name())
                .orElseThrow(() -> new IllegalStateException("Game mode " + mode + " is missing"));
    }
}
