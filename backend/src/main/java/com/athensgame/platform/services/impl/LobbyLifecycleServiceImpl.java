package com.athensgame.platform.services.impl;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.entities.LobbyMembership;
import com.athensgame.platform.entities.PlaySession;
import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.Participant;
import com.athensgame.platform.models.LobbyLifecycleViews.SelectedGame;
import com.athensgame.platform.models.PlaySessionSnapshot;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.AccountRepository;
import com.athensgame.platform.repositories.LobbyMembershipRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import com.athensgame.platform.repositories.LobbyStateRepository;
import com.athensgame.platform.repositories.PlaySessionRepository;
import com.athensgame.platform.services.LobbyLifecycleService;
import com.athensgame.platform.services.PreparedGameService;
import tools.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class LobbyLifecycleServiceImpl implements LobbyLifecycleService {

    private static final int SESSION_MINUTES = 30;

    private final AccountRepository accounts;
    private final LobbyRepository lobbies;
    private final LobbyMembershipRepository memberships;
    private final LobbyStateRepository states;
    private final PlaySessionRepository sessions;
    private final PreparedGameService preparedGames;

    public LobbyLifecycleServiceImpl(
            AccountRepository accounts,
            LobbyRepository lobbies,
            LobbyMembershipRepository memberships,
            LobbyStateRepository states,
            PlaySessionRepository sessions,
            PreparedGameService preparedGames) {
        this.accounts = accounts;
        this.lobbies = lobbies;
        this.memberships = memberships;
        this.states = states;
        this.sessions = sessions;
        this.preparedGames = preparedGames;
    }

    @Override
    @Transactional
    public LobbyDetails create(UUID accountId, JsonNode request) {
        requireAccountLock(accountId);
        requireFields(request, Set.of("gameId", "version", "followUpsEnabled"));
        UUID gameId = uuid(request, "gameId");
        int version = positiveInt(request, "version");
        var game = preparedGames.requireAvailable(gameId, version);
        if (!game.isComplete()) {
            throw notFound("Prepared game is unavailable");
        }

        GameMode mode = game.mode();
        boolean followUpsEnabled = optionalBoolean(request, "followUpsEnabled")
                .orElse(mode == GameMode.CITY);
        if (mode == GameMode.MUSEUM && followUpsEnabled) {
            throw badRequest("Museum follow-ups are not supported");
        }
        if (mode == GameMode.MUSEUM
                && memberships.existsByAccountIdAndMode_NameAndActiveTrue(accountId, mode.name())) {
            throw conflict("Player already has an active Museum membership");
        }

        var waiting = states.findByName(LobbyStatus.WAITING.name())
                .orElseThrow(() -> new IllegalStateException("Lobby status WAITING is missing"));
        Lobby lobby = lobbies.save(new Lobby(
                UUID.randomUUID(),
                game.modeReference(),
                game.titleEn(),
                waiting,
                2,
                game.id(),
                game.version(),
                followUpsEnabled));
        memberships.save(new LobbyMembership(
                UUID.randomUUID(), lobby, accountId, true, true, mode == GameMode.MUSEUM, 1));
        return toDetails(lobby);
    }

    @Override
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public LobbyDetails details(UUID accountId, UUID lobbyId) {
        Lobby lobby = requireLobby(lobbyId);
        requireMember(lobby.id(), accountId);
        return toDetails(lobby);
    }

    @Override
    public InvitationDetails invitation(UUID accountId, UUID lobbyId) {
        Lobby lobby = requireLobby(lobbyId);
        requireMember(lobby.id(), accountId);
        return new InvitationDetails(lobby.id(), lobby.invitationToken());
    }

    @Override
    @Transactional
    public LobbyDetails join(UUID accountId, JsonNode request) {
        requireFields(request, Set.of("invitationToken"));
        String token = requiredText(request, "invitationToken");
        UUID lobbyId = lobbies.findLobbyIdByInvitationToken(token)
                .orElseThrow(() -> notFound("Invitation is unavailable"));

        requireAccountLock(accountId);
        Lobby lobby = lockLobby(lobbyId);
        if (!lobby.invitationToken().equals(token)) {
            throw notFound("Invitation is unavailable");
        }
        var current = memberships.findByLobbyIdAndAccountId(lobby.id(), accountId);
        if (current.isPresent()) {
            if (current.get().active()) {
                return toDetails(lobby);
            }
            throw conflict("Inactive membership cannot be reactivated");
        }
        if (lobby.status() != LobbyStatus.WAITING) {
            throw conflict("Lobby is no longer waiting");
        }
        var active = memberships.findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(lobby.id());
        if (active.size() >= lobby.capacity()) {
            throw conflict("Lobby is full");
        }
        if (lobby.mode() == GameMode.MUSEUM
                && memberships.existsByAccountIdAndMode_NameAndActiveTrue(accountId, GameMode.MUSEUM.name())) {
            throw conflict("Player already has an active Museum membership");
        }
        boolean museum = lobby.mode() == GameMode.MUSEUM;
        int teamNumber = museum && active.stream().anyMatch(member -> member.teamNumber() == 1) ? 2 : 1;
        memberships.save(new LobbyMembership(
                UUID.randomUUID(), lobby, accountId, true, false, museum, teamNumber));
        return toDetails(lobby);
    }

    @Override
    @Transactional
    public LobbyDetails readiness(UUID accountId, UUID lobbyId, JsonNode request) {
        requireAccountLock(accountId);
        requireFields(request, Set.of("ready"));
        boolean ready = requiredBoolean(request, "ready");
        Lobby lobby = lockLobby(lobbyId);
        requireMember(lobby.id(), accountId);
        if (lobby.mode() != GameMode.CITY) {
            throw conflict("Museum readiness is automatic");
        }
        if (lobby.status() != LobbyStatus.WAITING) {
            throw conflict("Readiness cannot change after start");
        }
        memberships.findByLobbyIdAndAccountIdAndActiveTrue(lobby.id(), accountId)
                .orElseThrow(() -> notFound("Lobby is unavailable"))
                .ready(ready);
        return toDetails(lobby);
    }

    @Override
    @Transactional
    public LobbyDetails start(UUID accountId, UUID lobbyId, JsonNode request) {
        requireEmptyObject(request);
        requireAccountLock(accountId);
        Lobby lobby = lockLobby(lobbyId);
        LobbyMembership requester = requireMember(lobby.id(), accountId);
        if (!requester.gameMaster()) {
            throw conflict("Only the participating Game Master can start");
        }
        var existing = sessions.findByLobbyId(lobby.id());
        if (existing.isPresent()) {
            return toDetails(lobby);
        }
        if (lobby.status() != LobbyStatus.WAITING) {
            throw conflict("Lobby cannot be started");
        }
        List<LobbyMembership> players =
                memberships.findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(lobby.id());
        if (players.size() != lobby.capacity() || players.size() != 2) {
            throw conflict("Both Players must join before start");
        }
        if (players.stream().anyMatch(player -> !player.ready())) {
            throw conflict("Both Players must be ready before start");
        }
        if (lobby.selectedGameId() == null || lobby.selectedGameVersion() == null || lobby.followUpsEnabled() == null) {
            throw conflict("Lobby has no selected prepared game");
        }

        var content = preparedGames.freezeAvailable(lobby.selectedGameId(), lobby.selectedGameVersion());
        var frozenParticipants = players.stream()
                .map(player -> new PlaySessionSnapshot.Participant(
                        player.accountId(), player.gameMaster(), player.ready(), player.teamNumber()))
                .toList();
        var snapshot = new PlaySessionSnapshot(
                lobby.selectedGameId(),
                lobby.selectedGameVersion(),
                content,
                new PlaySessionSnapshot.Rules(lobby.mode(), lobby.capacity(), lobby.followUpsEnabled(), SESSION_MINUTES),
                frozenParticipants);
        OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
        OffsetDateTime deadline = startedAt.plusMinutes(SESSION_MINUTES);
        sessions.save(new PlaySession(UUID.randomUUID(), lobby, snapshot, startedAt, deadline));
        lobby.status(states.findByName(LobbyStatus.PLAYING.name())
                .orElseThrow(() -> new IllegalStateException("Lobby status PLAYING is missing")));
        lobbies.save(lobby);
        return toDetails(lobby);
    }

    private void requireAccountLock(UUID accountId) {
        accounts.findByIdForUpdate(accountId).orElseThrow(() -> notFound("Account is unavailable"));
    }

    private Lobby lockLobby(UUID lobbyId) {
        return lobbies.findByIdForUpdate(lobbyId).orElseThrow(() -> notFound("Lobby is unavailable"));
    }

    private Lobby requireLobby(UUID lobbyId) {
        return lobbies.findById(lobbyId).orElseThrow(() -> notFound("Lobby is unavailable"));
    }

    private LobbyMembership requireMember(UUID lobbyId, UUID accountId) {
        return memberships.findByLobbyIdAndAccountIdAndActiveTrue(lobbyId, accountId)
                .orElseThrow(() -> notFound("Lobby is unavailable"));
    }

    private LobbyDetails toDetails(Lobby lobby) {
        List<LobbyMembership> members =
                memberships.findByLobbyIdAndActiveTrueOrderByTeamNumberAscJoinedAtAsc(lobby.id());
        var session = sessions.findByLobbyId(lobby.id()).orElse(null);
        var selectedGame = lobby.selectedGameId() == null
                ? null
                : new SelectedGame(
                        lobby.selectedGameId(),
                        lobby.selectedGameVersion(),
                        lobby.mode().name().toLowerCase(java.util.Locale.ROOT),
                        lobby.title());
        return new LobbyDetails(
                lobby.id(),
                selectedGame,
                lobby.status().name().toLowerCase(java.util.Locale.ROOT),
                lobby.capacity(),
                members.size(),
                lobby.followUpsEnabled(),
                members.size() == lobby.capacity() && members.stream().allMatch(LobbyMembership::ready),
                members.stream()
                        .map(member -> new Participant(
                                member.accountId(), member.gameMaster(), member.ready(), member.teamNumber()))
                        .toList(),
                session == null ? null : session.id(),
                session == null ? null : session.startedAt(),
                session == null ? null : session.deadline());
    }

    private static void requireFields(JsonNode request, Set<String> allowed) {
        if (request == null || !request.isObject()) {
            throw badRequest("A JSON object is required");
        }
        request.propertyNames().forEach(field -> {
            if (!allowed.contains(field)) {
                throw badRequest("Unsupported field: " + field);
            }
        });
    }

    private static void requireEmptyObject(JsonNode request) {
        if (request == null) {
            return;
        }
        requireFields(request, Set.of());
    }

    private static UUID uuid(JsonNode request, String field) {
        String value = requiredText(request, field);
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException exception) {
            throw badRequest(field + " must be a UUID");
        }
    }

    private static int positiveInt(JsonNode request, String field) {
        JsonNode value = request.get(field);
        if (value == null || !value.isIntegralNumber() || !value.canConvertToInt() || value.intValue() < 1) {
            throw badRequest(field + " must be a positive integer");
        }
        return value.intValue();
    }

    private static String requiredText(JsonNode request, String field) {
        JsonNode value = request.get(field);
        if (value == null || !value.isTextual() || value.textValue().isBlank()) {
            throw badRequest(field + " is required");
        }
        return value.textValue();
    }

    private static boolean requiredBoolean(JsonNode request, String field) {
        JsonNode value = request.get(field);
        if (value == null || !value.isBoolean()) {
            throw badRequest(field + " must be a boolean");
        }
        return value.booleanValue();
    }

    private static java.util.Optional<Boolean> optionalBoolean(JsonNode request, String field) {
        if (!request.has(field)) {
            return java.util.Optional.empty();
        }
        return java.util.Optional.of(requiredBoolean(request, field));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
