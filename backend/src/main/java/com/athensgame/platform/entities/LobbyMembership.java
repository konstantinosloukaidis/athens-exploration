package com.athensgame.platform.entities;

import java.time.OffsetDateTime;
import java.util.UUID;

import com.athensgame.platform.models.GameMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "lobby_memberships", schema = "athens")
public class LobbyMembership {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lobby_id", nullable = false)
    private Lobby lobby;

    @Column(name = "account_id", nullable = false)
    private UUID accountId;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", nullable = false, length = 16)
    private GameMode mode;

    @Column(name = "active", nullable = false)
    private boolean active;

    @Column(name = "is_game_master", nullable = false)
    private boolean gameMaster;

    @Column(name = "joined_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime joinedAt;

    protected LobbyMembership() {
    }

    public LobbyMembership(
            UUID id, Lobby lobby, UUID accountId, GameMode mode, boolean active, boolean gameMaster) {
        this.id = id;
        this.lobby = lobby;
        this.accountId = accountId;
        this.mode = mode;
        this.active = active;
        this.gameMaster = gameMaster;
    }

    public UUID id() {
        return id;
    }

    public Lobby lobby() {
        return lobby;
    }

    public UUID accountId() {
        return accountId;
    }

    public GameMode mode() {
        return mode;
    }

    public boolean active() {
        return active;
    }

    public boolean gameMaster() {
        return gameMaster;
    }

    public OffsetDateTime joinedAt() {
        return joinedAt;
    }
}
