package com.athensgame.platform.entities;

import java.time.OffsetDateTime;

import com.athensgame.platform.models.PlaySessionSnapshot;
import com.athensgame.platform.models.PlaySessionProgress;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "play_sessions", schema = "athens")
public class PlaySession extends AuditedEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "play_sessions_id_gen")
    @SequenceGenerator(
            name = "play_sessions_id_gen", sequenceName = "play_sessions_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lobby_id", nullable = false, unique = true)
    private Lobby lobby;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "snapshot", nullable = false, columnDefinition = "jsonb")
    private PlaySessionSnapshot snapshot;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "progress", nullable = false, columnDefinition = "jsonb")
    private PlaySessionProgress progress = new PlaySessionProgress();

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "deadline", nullable = false)
    private OffsetDateTime deadline;

    protected PlaySession() {
    }

    public PlaySession(
            Lobby lobby, PlaySessionSnapshot snapshot, OffsetDateTime startedAt, OffsetDateTime deadline) {
        this.lobby = lobby;
        this.snapshot = snapshot;
        this.startedAt = startedAt;
        this.deadline = deadline;
    }

    public Long id() {
        return id;
    }

    public Lobby lobby() {
        return lobby;
    }

    public PlaySessionSnapshot snapshot() {
        return snapshot;
    }

    public PlaySessionProgress progress() {
        return progress;
    }

    public void progress(PlaySessionProgress progress) {
        this.progress = progress;
    }

    public OffsetDateTime startedAt() {
        return startedAt;
    }

    public OffsetDateTime deadline() {
        return deadline;
    }
}
