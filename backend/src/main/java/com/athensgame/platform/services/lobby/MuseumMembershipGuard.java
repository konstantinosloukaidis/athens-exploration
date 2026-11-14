package com.athensgame.platform.services.lobby;

import java.util.UUID;

import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import org.springframework.stereotype.Component;

@Component
public class MuseumMembershipGuard {

    private final LobbyMembershipRepository memberships;

    public MuseumMembershipGuard(LobbyMembershipRepository memberships) {
        this.memberships = memberships;
    }

    public void requireNone(UUID accountId, GameMode mode) {
        if (mode == GameMode.MUSEUM
                && memberships.existsByAccountIdAndMode_NameAndActiveTrue(accountId, mode.name())) {
            throw new PlatformException(ErrorCode.MUSEUM_MEMBERSHIP_EXISTS);
        }
    }
}
