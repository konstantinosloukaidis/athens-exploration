package com.athensgame.platform.services.lobby;


import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.LobbyAccountRepository;
import org.springframework.stereotype.Component;

@Component
public class MuseumMembershipGuard {

    private final LobbyAccountRepository memberships;

    public MuseumMembershipGuard(LobbyAccountRepository memberships) {
        this.memberships = memberships;
    }

    public void requireNone(Long accountId, GameMode mode) {
        if (mode == GameMode.MUSEUM
                && memberships.existsByAccountIdAndMode_NameAndActiveTrue(accountId, mode.name())) {
            throw new PlatformException(ErrorCode.MUSEUM_MEMBERSHIP_EXISTS);
        }
    }
}
