package com.athensgame.platform.entities;

import java.time.OffsetDateTime;

import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.LobbyRules;
import com.athensgame.platform.models.enums.GameMode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "lobby_memberships", schema = "athens")
public class LobbyMembership {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "lobby_memberships_id_gen")
    @SequenceGenerator(
            name = "lobby_memberships_id_gen", sequenceName = "lobby_memberships_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lobby_id", nullable = false)
    private Lobby lobby;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mode_id", nullable = false)
    private Mode mode;

    @Column(name = "active", nullable = false)
    private boolean active;

    @Column(name = "is_game_master", nullable = false)
    private boolean gameMaster;

    @Column(name = "ready", nullable = false)
    private boolean ready;

    @Column(name = "team_number", nullable = false)
    private int teamNumber;

    @Column(name = "joined_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime joinedAt;

    protected LobbyMembership() {
    }

    public LobbyMembership(Lobby lobby, Long accountId, boolean active, boolean gameMaster) {
        this.lobby = lobby;
        this.accountId = accountId;
        this.mode = lobby.modeReference();
        this.active = active;
        this.gameMaster = gameMaster;
        this.ready = lobby.mode() == GameMode.MUSEUM;
        this.teamNumber = 1;
    }

    public LobbyMembership(
            Lobby lobby, Long accountId, boolean active, boolean gameMaster, boolean ready, int teamNumber) {
        this(lobby, accountId, active, gameMaster);
        this.ready = ready;
        this.teamNumber = teamNumber;
    }

    public static LobbyMembership host(Lobby lobby, Long accountId) {
        return new LobbyMembership(
                lobby, accountId, true, true, lobby.isMuseum(), LobbyRules.FIRST_TEAM);
    }

    public static LobbyMembership joiner(Lobby lobby, Long accountId, int teamNumber) {
        return new LobbyMembership(lobby, accountId, true, false, lobby.isMuseum(), teamNumber);
    }

    public void requireActive() {
        if (!active) {
            throw new PlatformException(ErrorCode.MEMBERSHIP_INACTIVE);
        }
    }

    public void requireGameMaster() {
        if (!gameMaster) {
            throw new PlatformException(ErrorCode.NOT_GAME_MASTER);
        }
    }

    public Long id() {
        return id;
    }

    public Lobby lobby() {
        return lobby;
    }

    public Long accountId() {
        return accountId;
    }

    public GameMode mode() {
        return GameMode.valueOf(mode.name());
    }

    public boolean active() {
        return active;
    }

    public boolean gameMaster() {
        return gameMaster;
    }

    public boolean ready() {
        return ready;
    }

    public int teamNumber() {
        return teamNumber;
    }

    public void ready(boolean ready) {
        this.ready = ready;
    }

    public OffsetDateTime joinedAt() {
        return joinedAt;
    }
}
