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

    @Column(name = "selected_game_id")
    private UUID selectedGameId;

    @Column(name = "selected_game_version")
    private Integer selectedGameVersion;

    @Column(name = "follow_ups_enabled")
    private Boolean followUpsEnabled;

    @Column(name = "invitation_token", nullable = false, unique = true, length = 36)
    private String invitationToken;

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
        this.invitationToken = UUID.randomUUID().toString();
    }

    public Lobby(
            UUID id,
            Mode mode,
            String title,
            LobbyState status,
            int capacity,
            UUID selectedGameId,
            int selectedGameVersion,
            boolean followUpsEnabled) {
        this(id, mode, title, status, capacity);
        this.selectedGameId = selectedGameId;
        this.selectedGameVersion = selectedGameVersion;
        this.followUpsEnabled = followUpsEnabled;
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

    public UUID selectedGameId() {
        return selectedGameId;
    }

    public Integer selectedGameVersion() {
        return selectedGameVersion;
    }

    public Boolean followUpsEnabled() {
        return followUpsEnabled;
    }

    public String invitationToken() {
        return invitationToken;
    }

    public void status(LobbyState status) {
        this.status = status;
    }

    public OffsetDateTime createdAt() {
        return createdAt;
    }

    public List<LobbyMembership> memberships() {
        return memberships;
    }
}
