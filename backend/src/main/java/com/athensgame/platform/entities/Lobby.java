package com.athensgame.platform.entities;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.athensgame.platform.models.GameMode;
import com.athensgame.platform.models.LobbyStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "lobbies", schema = "athens")
public class Lobby {

    @Id
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "mode", nullable = false, length = 16)
    private GameMode mode;

    @Column(name = "title", nullable = false, length = 160)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private LobbyStatus status;

    @Column(name = "capacity", nullable = false)
    private int capacity;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @OneToMany(mappedBy = "lobby")
    private List<LobbyMembership> memberships;

    protected Lobby() {
    }

    public Lobby(UUID id, GameMode mode, String title, LobbyStatus status, int capacity) {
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
        return mode;
    }

    public String title() {
        return title;
    }

    public LobbyStatus status() {
        return status;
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
