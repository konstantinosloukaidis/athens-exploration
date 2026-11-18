package com.athensgame.platform.services.impl;


import com.athensgame.platform.entities.Lobby;
import com.athensgame.platform.exceptions.ErrorCode;
import com.athensgame.platform.exceptions.PlatformException;
import com.athensgame.platform.models.LobbyLifecycleRequests.CreateLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.JoinLobby;
import com.athensgame.platform.models.LobbyLifecycleRequests.SetReadiness;
import com.athensgame.platform.models.LobbyLifecycleRequests.StartLobby;
import com.athensgame.platform.models.LobbyLifecycleViews.InvitationDetails;
import com.athensgame.platform.models.LobbyLifecycleViews.LobbyDetails;
import com.athensgame.platform.entities.LobbyAccount;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.models.enums.LobbyStatus;
import com.athensgame.platform.repositories.LobbyAccountRepository;
import com.athensgame.platform.repositories.LobbyRepository;
import com.athensgame.platform.repositories.PlaySessionRepository;
import com.athensgame.platform.services.LobbyLifecycleService;
import com.athensgame.platform.services.PreparedGameService;
import com.athensgame.platform.services.lobby.ActiveMembers;
import com.athensgame.platform.services.lobby.LobbyDetailsMapper;
import com.athensgame.platform.services.lobby.LobbyLocator;
import com.athensgame.platform.services.lobby.LobbyStatusResolver;
import com.athensgame.platform.services.lobby.MuseumMembershipGuard;
import com.athensgame.platform.services.lobby.PlaySessionFactory;
import com.athensgame.platform.services.lobby.TeamAssigner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LobbyLifecycleServiceImpl implements LobbyLifecycleService {

    private final LobbyRepository lobbies;
    private final LobbyAccountRepository memberships;
    private final PlaySessionRepository sessions;
    private final PreparedGameService preparedGames;
    private final LobbyLocator locator;
    private final LobbyStatusResolver statuses;
    private final MuseumMembershipGuard museumGuard;
    private final ActiveMembers activeMembers;
    private final LobbyDetailsMapper details;
    private final PlaySessionFactory sessionFactory;

    public LobbyLifecycleServiceImpl(
            LobbyRepository lobbies,
            LobbyAccountRepository memberships,
            PlaySessionRepository sessions,
            PreparedGameService preparedGames,
            LobbyLocator locator,
            LobbyStatusResolver statuses,
            MuseumMembershipGuard museumGuard,
            ActiveMembers activeMembers,
            LobbyDetailsMapper details,
            PlaySessionFactory sessionFactory) {
        this.lobbies = lobbies;
        this.memberships = memberships;
        this.sessions = sessions;
        this.preparedGames = preparedGames;
        this.locator = locator;
        this.statuses = statuses;
        this.museumGuard = museumGuard;
        this.activeMembers = activeMembers;
        this.details = details;
        this.sessionFactory = sessionFactory;
    }

    @Override
    @Transactional
    public LobbyDetails create(Long accountId, CreateLobby request) {
        locator.lockAccount(accountId);
        var game = preparedGames.requireAvailable(request.gameId(), request.version());
        if (!game.isComplete()) {
            throw new PlatformException(ErrorCode.PREPARED_GAME_UNAVAILABLE);
        }
        boolean followUps = resolveFollowUps(request, game.mode());
        museumGuard.requireNone(accountId, game.mode());
        Lobby lobby = lobbies.save(Lobby.forGame(game, statuses.of(LobbyStatus.WAITING), followUps));
        memberships.save(LobbyAccount.host(lobby, accountId));
        return details.toDetails(lobby);
    }

    @Override
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public LobbyDetails details(Long accountId, Long lobbyId) {
        return details.toDetails(locator.findForMember(lobbyId, accountId));
    }

    @Override
    public InvitationDetails invitation(Long accountId, Long lobbyId) {
        Lobby lobby = locator.findForMember(lobbyId, accountId);
        return new InvitationDetails(lobby.id(), lobby.invitationToken());
    }

    @Override
    @Transactional
    public LobbyDetails join(Long accountId, JoinLobby request) {
        String token = request.invitationToken();
        Long lobbyId = lobbies.findLobbyIdByInvitationToken(token)
                .orElseThrow(() -> new PlatformException(ErrorCode.INVITATION_UNAVAILABLE));
        locator.lockAccount(accountId);
        Lobby lobby = locator.lock(lobbyId);
        lobby.requireInvitation(token);

        var existing = memberships.findByLobbyIdAndAccountId(lobby.id(), accountId);
        if (existing.isPresent()) {
            existing.get().requireActive();
            return details.toDetails(lobby);
        }
        lobby.requireWaiting(ErrorCode.LOBBY_NOT_WAITING);
        var active = activeMembers.of(lobby);
        lobby.requireRoomFor(active.size());
        museumGuard.requireNone(accountId, lobby.mode());
        memberships.save(LobbyAccount.joiner(lobby, accountId, TeamAssigner.nextTeam(lobby, active)));
        return details.toDetails(lobby);
    }

    @Override
    @Transactional
    public LobbyDetails readiness(Long accountId, SetReadiness request) {
        locator.lockAccount(accountId);
        Lobby lobby = locator.lock(request.lobbyId());
        LobbyAccount member = locator.requireMember(lobby.id(), accountId);
        lobby.requireManualReadiness();
        lobby.requireWaiting(ErrorCode.READINESS_LOCKED);
        member.ready(request.ready());
        return details.toDetails(lobby);
    }

    @Override
    @Transactional
    public LobbyDetails start(Long accountId, StartLobby request) {
        locator.lockAccount(accountId);
        Lobby lobby = locator.lock(request.lobbyId());
        locator.requireMember(lobby.id(), accountId).requireGameMaster();
        if (sessions.findByLobbyId(lobby.id()).isPresent()) {
            return details.toDetails(lobby);
        }
        lobby.requireWaiting(ErrorCode.LOBBY_NOT_STARTABLE);
        var players = activeMembers.of(lobby);
        lobby.requireStartable(players);
        sessions.save(sessionFactory.create(lobby, players));
        lobby.status(statuses.of(LobbyStatus.PLAYING));
        lobbies.save(lobby);
        return details.toDetails(lobby);
    }

    private static boolean resolveFollowUps(CreateLobby request, GameMode mode) {
        boolean followUps = request.followUpsEnabled() != null ? request.followUpsEnabled() : mode == GameMode.CITY;
        if (mode == GameMode.MUSEUM && followUps) {
            throw new PlatformException(ErrorCode.MUSEUM_FOLLOW_UPS_UNSUPPORTED);
        }
        return followUps;
    }
}
