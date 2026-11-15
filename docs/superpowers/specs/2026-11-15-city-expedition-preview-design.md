# City expedition preview design

## Goal and scope

Add a local-only, connected preview for the five City expedition screens:
Expedition Party Lobby, Thread Selection Overview, Thread Detail, Optional
Location Follow-ups, and All Locations Completed/Finish. The preview
demonstrates the existing City MVP rules without implementing gameplay or
changing API-backed lobby, catalog, or settings behavior.

## Entry and navigation

Add a clearly labeled preview entry on Personal Lobbies, separate from Create
and Join. It opens the local sample Expedition Party Lobby and states that it
does not create or join a real lobby. The five preview routes connect in order:

1. Lobby readiness and explicit GM start.
2. Thread overview and explicit activation/switching, with at most one active
   thread.
3. Current clue, simulated arrival, and location-question progression.
4. Optional location-unlocked multiple-choice follow-ups, with a way to skip
   them and continue location play.
5. Three locations completed, remaining follow-ups, and explicit Finish.

Navigation uses Expo Router. Existing app chrome and back navigation remain
available. Preview actions are labeled as simulations and never imply that
real location, lobby, or gameplay services have run.

## UI and state

Use the existing typed React Native UI primitives, theme, and screen/style
conventions. Extract only UI shared across multiple preview screens, such as a
participant row or thread summary. Keep route containers responsible for
navigation and presentational screens callback-driven.

Keep sample content and progress in a preview-specific, in-memory Zustand store,
separate from API DTOs and existing auth, lobby-mode, and game-setup stores. The
fixture is a two-player cooperative City lobby with two threads (two sequential
locations in Thread A and one in Thread B), a one-active-thread limit, and
three total locations. The current player can ready up; preview-only controls
may simulate the other player's readiness and arrival. Follow-ups are optional,
earn no points, do not advance location progress, and remain available until
Finish. The sample ends only when Finish is selected; there is no automatic
start or completion.

All interface text and sample game content come from English and Greek i18n
JSON resources. No backend requests, GPS permissions, persistence, offline
queueing, or production API changes are in scope.

## Implementation and verification

Five agents each own one screen component and its dedicated styles/tests, and
each makes a scoped commit in an isolated worktree. The orchestrator owns the
shared preview store/components, route and entry wiring, localization
integration, cross-screen tests, and final integration. Agents use the
agreed typed screen/state contracts and existing generic components to avoid
colliding changes.

Verify with mobile `npm run typecheck`, relevant UI and navigation tests, and
`npx expo export --platform ios` from `mobileapp/`.
