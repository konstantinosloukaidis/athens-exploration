package com.athensgame.platform.entities;

import java.time.OffsetDateTime;
import java.util.UUID;

import com.athensgame.platform.models.PlaySessionSnapshot;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "play_sessions", schema = "athens")
public class PlaySession {

    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lobby_id", nullable = false, unique = true)
    private Lobby lobby;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "snapshot", nullable = false, columnDefinition = "jsonb")
    private PlaySessionSnapshot snapshot;

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "deadline", nullable = false)
    private OffsetDateTime deadline;

    protected PlaySession() {
    }

    public PlaySession(
            UUID id, Lobby lobby, PlaySessionSnapshot snapshot, OffsetDateTime startedAt, OffsetDateTime deadline) {
        this.id = id;
        this.lobby = lobby;
        this.snapshot = snapshot;
        this.startedAt = startedAt;
        this.deadline = deadline;
    }

    public UUID id() {
        return id;
    }

    public Lobby lobby() {
        return lobby;
    }

    public PlaySessionSnapshot snapshot() {
        return snapshot;
    }

    public OffsetDateTime startedAt() {
        return startedAt;
    }

    public OffsetDateTime deadline() {
        return deadline;
    }
}
