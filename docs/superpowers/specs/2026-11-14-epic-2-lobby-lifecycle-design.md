# Epic 2: prepared games and private lobby lifecycle

## Scope

Implement approved Stories 2.2-2.6. Preserve Story 2.1, authentication,
native Spring execution, and the existing controller/service/repository layers.
No frontend changes, authoring portal, content pipeline, gameplay engine,
guests, leave/delete behavior, GM transfer, or Museum gameplay.

## Persistence

- Keep Spring Data JPA and Hibernate schema validation.
- Use normal additive Liquibase changesets. Do not rewrite the baseline, add
  legacy-schema conversion machinery, or disable checksum validation.
- Keep categorical references in lookup tables with foreign keys.
- Prepared content is relational: games, threads, locations, questions, and
  answer options. Each prepared-game row represents a specific version.
- Store complete plain-text content, answers, explanations and provenance.
  The user's subsequent clarification removes bilingual fields and retains English;
  no translation tables or language-keyed DTOs are included.
  Bilingual columns are sufficient; no configurable localization framework.
- Locations retain private coordinates, arrival-zone configuration, and site
  validation. Real City availability requires validated sites. Demo content
  remains explicitly non-production.
- Lobby additions hold the selected game/version, supported settings and a
  persisted private invitation token. Membership additions hold readiness and
  the fixed MVP Team assignment.
- One play-session row per lobby stores an immutable JSONB content/rules snapshot,
  server start time, and deadline. Never expose that snapshot through lobby DTOs.

## API and behavior

### 2.2: catalog

`GET /api/games?mode=city|museum` returns available prepared-game summaries.
`GET /api/games/{id}` returns safe metadata and supported settings.
Both require authentication and expose no answers, targets, or internal AI markers.
Selection does not create a lobby or start anything.

Require complete, versioned plain-text content before selection. Opt-in
`local,prepared-game-fixtures` initialization provides complete demo City and
Museum definitions, excludes production profiles, and preserves existing rows.
Existing lobby-fixture behavior remains unchanged.

### 2.3: creation and details

`POST /api/lobbies` accepts the selected prepared game/version and supported
settings. It derives identity and GM authority from the authenticated principal.
Create the lobby and participating GM membership in one transaction.

`GET /api/lobbies/{id}` is member-only, including for global ADMIN accounts.
Return safe selected-game metadata, status, participants, readiness and Team
assignment. Capacity remains two: one cooperative City Team, or two one-Player
Museum Teams. City members begin unready; Museum members are automatically ready.

Preserve multiple City memberships and the existing single-active-Museum limit.
Existing fixture lobbies without a selected game remain listable; do not silently
attach content or reset their progress. Reject starting an unconfigured lobby.

### 2.4: invitation and join

`GET /api/lobbies/{id}/invitation` exposes the persisted private invitation token
only to members.
`POST /api/lobbies/join` accepts that token and joins the existing waiting lobby.
Do not accept client-supplied identity, authority, Team assignment or replacement
lobby creation.

Active-member retries return existing membership without mutation. Newcomers
require a waiting lobby, an available slot, and a valid Museum membership limit.
Inactive membership is not implicitly reactivated. Joining never auto-starts.

### 2.5: readiness

`PUT /api/lobbies/{id}/readiness` changes only the caller's City readiness.
Reject non-members, identity/authority fields, Museum manual changes, and changes
after start. Everyone-ready requires both Players. Never auto-start.

### 2.6: explicit GM start

`POST /api/lobbies/{id}/start` requires the participating GM and both Players.
City additionally requires both ready; Museum uses automatic readiness.
Freeze the selected content and supported rules, create the play session, and
change lobby status atomically. The deadline is exactly 30 minutes after start.

Authorized repeated starts return the same session and timestamps. They must
not extend the deadline, replace the snapshot, or reset progress. Member-visible
lobby details expose only safe shared start metadata. Museum stops at this
start-state contract.

## Transactions and failures

Use PostgreSQL-backed JPA row locks for lobby mutations. Serialize competing
Museum membership writes through the account row, retaining the existing unique
index as enforcement. Use a consistent account-before-lobby lock order.
No event bus, cache, distributed locks, or custom concurrency framework.

Keep existing session serialization and security behavior. Mutations require
CSRF. Reject malformed inputs and client-supplied authority explicitly.
Use HTTP 400 for invalid input/settings, 404 for unavailable games or inaccessible
lobbies/invitations, and 409 for capacity, membership or state conflicts.
No partial writes or success-shaped error fallbacks.

## Delivery and verification

Use two parallel implementation subagents with disjoint file ownership:
prepared catalog/content, and the dependent lobby lifecycle. Agree their shared
interfaces first; integrate and verify both together. The orchestrator owns the
changelog, shared test support, existing regression tests and documentation.
Workers do not concurrently run Maven or modify the Git index.
Keep the current branch and preserve concurrent work; commit only scoped files.

Verify against isolated PostgreSQL: content completeness/privacy, idempotent
fixtures, creation rollback, member-only details, Museum limits, concurrent joins,
readiness/start races, immutable snapshots, one session per lobby, and unchanged
30-minute deadlines. Retain Story 2.1's one-statement listing regression.

Canonical acceptance criteria: the approved Stories 2.2-2.6 in
`/Users/kloukaidis002/Documents/personal/_bmad-output/planning-artifacts/epics.md`.
