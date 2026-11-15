package com.athensgame.platform.entities;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;

import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.LobbyRules;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

@Entity
@Table(name = "lobbies", schema = "athens")
public class Lobby extends AuditedEntity {

    private static final SecureRandom TOKEN_RANDOM = new SecureRandom();

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "lobbies_id_gen")
    @SequenceGenerator(
            name = "lobbies_id_gen", sequenceName = "lobbies_id_seq",
            schema = "athens", allocationSize = 1)
    private Long id;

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
    private Long selectedGameId;

    @Column(name = "selected_game_version")
    private Integer selectedGameVersion;

    @Column(name = "follow_ups_enabled")
    private Boolean followUpsEnabled;

    @Column(name = "invitation_token", nullable = false, length = 8)
    private String invitationToken;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @OneToMany(mappedBy = "lobby")
    private List<LobbyMembership> memberships;

    protected Lobby() {
    }

    public Lobby(Mode mode, String title, LobbyState status, int capacity) {
        this.mode = mode;
        this.title = title;
        this.status = status;
        this.capacity = capacity;
        byte[] token = new byte[6];
        TOKEN_RANDOM.nextBytes(token);
        this.invitationToken = Base64.getUrlEncoder().withoutPadding().encodeToString(token);
    }

    public Lobby(
            Mode mode,
            String title,
            LobbyState status,
            int capacity,
            Long selectedGameId,
            int selectedGameVersion,
            boolean followUpsEnabled) {
        this(mode, title, status, capacity);
        this.selectedGameId = selectedGameId;
        this.selectedGameVersion = selectedGameVersion;
        this.followUpsEnabled = followUpsEnabled;
    }

    public static Lobby forGame(PreparedGame game, LobbyState waiting, boolean followUpsEnabled) {
        return new Lobby(
                game.modeReference(),
                game.title(),
                waiting,
                LobbyRules.REQUIRED_PLAYERS,
                game.id(),
                game.version(),
                followUpsEnabled);
    }

    public boolean isMuseum() {
        return mode() == GameMode.MUSEUM;
    }

    public boolean hasSelectedGame() {
        return selectedGameId != null && selectedGameVersion != null;
    }

    public boolean isFilledWithReady(List<LobbyMembership> members) {
        return members.size() == capacity && members.stream().allMatch(LobbyMembership::ready);
    }

    public void requireInvitation(String token) {
        if (!invitationToken.equals(token)) {
            throw new PlatformException(ErrorCode.INVITATION_UNAVAILABLE);
        }
    }

    public void requireWaiting(ErrorCode otherwise) {
        if (status() != LobbyStatus.WAITING) {
            throw new PlatformException(otherwise);
        }
    }

    public void requireRoomFor(int activeCount) {
        if (activeCount >= capacity) {
            throw new PlatformException(ErrorCode.LOBBY_FULL);
        }
    }

    public void requireManualReadiness() {
        if (mode() != GameMode.CITY) {
            throw new PlatformException(ErrorCode.READINESS_AUTOMATIC);
        }
    }

    public void requireStartable(List<LobbyMembership> players) {
        if (players.size() != capacity || players.size() != LobbyRules.REQUIRED_PLAYERS) {
            throw new PlatformException(ErrorCode.PLAYERS_MISSING);
        }
        if (players.stream().anyMatch(player -> !player.ready())) {
            throw new PlatformException(ErrorCode.PLAYERS_NOT_READY);
        }
        if (!hasSelectedGame() || followUpsEnabled == null) {
            throw new PlatformException(ErrorCode.NO_GAME_SELECTED);
        }
    }

    public Long id() {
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

    public Long selectedGameId() {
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
