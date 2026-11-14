package com.athensgame.platform.entities;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "lobbies", schema = "athens")
public class Lobby {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mode_id", nullable = false)
    private Mode mode;

    @Column(name = "title", nullable = false, length = 160)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "status_id", nullable = false)
    private LobbyState status;

    @Column(name = "capacity", nullable = false)
    private int capacity;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @OneToMany(mappedBy = "lobby")
    private List<LobbyMembership> memberships;

    protected Lobby() {
    }

    public Lobby(UUID id, Mode mode, String title, LobbyState status, int capacity) {
        this.id = id;
        this.mode = mode;
        this.title = title;
        this.status = status;
        this.capacity = capacity;
    }

    public UUID id() {
        return id;
    }

    public GameMode mode() {
        return GameMode.valueOf(mode.name());
    }

    public Mode modeReference() {
        return mode;
    }

    public String title() {
        return title;
    }

    public LobbyStatus status() {
        return LobbyStatus.valueOf(status.name());
    }

    public int capacity() {
        return capacity;
    }

    public OffsetDateTime createdAt() {
        return createdAt;
    }

    public List<LobbyMembership> memberships() {
        return memberships;
    }
}
