# Epic 2 Lobby Lifecycle Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development with the user's explicit parallel-execution override. Steps use checkbox syntax.

**Goal:** Complete approved backend Stories 2.2-2.6.

**Architecture:** Two parallel, disjoint writers share the interfaces below.
The orchestrator wires migrations, supplies shared PostgreSQL test support, then
compiles, verifies and reviews the integrated result. No concurrent Maven or Git
operations by workers.

**Tech Stack:** Java 25, Spring Boot 4.1.2, Spring Data JPA, Liquibase, PostgreSQL 18.7.

## Global Constraints

- Repository: `/Users/kloukaidis002/IdeaProjects/athens-big-escape-room`.
- Stay on the current branch; preserve concurrent work and staged changes.
- Preserve authentication, CSRF, session serialization and Story 2.1's one-query listing.
- Use root controllers, services, services/impl, repositories, entities and models.
- Use lookup-table foreign keys for categorical values, never categorical CHECK IN lists.
- Ordinary Liquibase SQL; the user permits editing the pre-production
  `prepared-games.sql` directly. No compatibility machinery or checksum overrides.
- Capacity two; City one cooperative Team, Museum two one-Player Teams.
- City two threads with 2+1 locations and at most one active thread.
- Optional City follow-ups are unscored. Museum retains its five-question contract.
- Start deadline is exactly 30 minutes after the immutable server start time.
- Complete plain-text content, answers, explanations and provenance must be retained.
  Subsequent user clarification removes bilingual fields and retains English only.
- Real City release requires site validation; dummy content is explicitly non-production.
- No frontend, gameplay engine, authoring portal, pipeline, guests, leave/delete or GM transfer.
- No shared-runtime database writes; validation uses isolated Testcontainers PostgreSQL.
- Workers write focused tests but do not run Maven or commit while parallel work is incomplete.
- Read the approved design and canonical Stories 2.2-2.6; they bind both tasks.

## Shared interfaces and ownership

Package prefix: `com.athensgame.platform`.
The catalog worker owns `PreparedGame` and `PreparedGameSnapshot`.
The lifecycle worker must not edit catalog-owned files.

```java
// services/PreparedGameService.java
public interface PreparedGameService {
    List<PreparedGameSummary> findAvailable(GameMode mode);
    PreparedGameDetails findAvailable(UUID gameId);
    PreparedGame requireAvailable(UUID gameId, int version);
    PreparedGameSnapshot freezeAvailable(UUID gameId, int version);
}
```

`GameMode` is the existing `models.enums.GameMode`.
The `PreparedGame` entity exposes `UUID id()`, `int version()`,
`GameMode mode()`, `Mode modeReference()`, `String title()`,
`String description()`, `boolean available()`, `boolean demo()` and
`boolean isComplete()`. It represents one complete prepared content version.
`models.PreparedGameSnapshot` is an immutable, strongly typed record containing
the entire content, private answers/coordinates/provenance and rules.
The lifecycle worker stores this type inside its own immutable session snapshot;
it never returns either snapshot in an API response.

Catalog summaries/details expose `id`, `version`, lower-case `mode`, plain-text
`title` and `description`, `demo`, and safe supported `settings`. The settings
describe the fixed mode-specific MVP above; no questions, answers or targets.

Shared test support is owned by the orchestrator:
`src/test/java/com/athensgame/platform/Epic2IntegrationSupport.java`.
It exposes protected `createDatabase()`, `connect(String database)`,
`start(String database, String... profiles)`, `login(context, String email)`,
`anonymousGet(context, String path)`, and `responseId(response)`.
`login` returns `PlayerClient`, with `get(path)`, `post(path, json)` and
`put(path, json)` returning `HttpResponse<String>`. It uses the existing default
USER/ADMIN accounts and real session cookies/CSRF.

The orchestrator alone modifies the master changelog, README, existing
`PlatformIntegrationTest.java` and shared test support. No worker edits these.
SQL files execute in order: `prepared-games.sql`, then `lobby-lifecycle.sql`.

### Task 1: Prepared catalog and versioned content (Story 2.2)

**Owned files:**
- New prepared-content entities and repositories, prefixed `Prepared`.
- `services/PreparedGameService.java`, `services/impl/PreparedGameServiceImpl.java`.
- `controllers/PreparedGamesController.java`.
- New catalog DTOs/snapshot models, prefixed `Prepared` (nested records allowed).
- `configurations/PreparedGameFixturesConfiguration.java`.
- `resources/db/changelog/sql/prepared-games.sql`.
- `test/java/com/athensgame/platform/PreparedGameIntegrationTest.java`.

**Consumes:** Existing Mode lookup/repository and shared test support.
**Produces:** The complete shared catalog interface above.

- [x] Write focused PostgreSQL tests, including:

```java
@Test
void catalogIsAuthenticatedAndModeFiltered() throws Exception {
    String database = createDatabase();
    try (var context = start(database, "local", "prepared-game-fixtures")) {
        assertThat(anonymousGet(context, "/api/games?mode=city").statusCode()).isEqualTo(401);
        var user = login(context, "user@athens.test");
        assertThat(user.get("/api/games").statusCode()).isEqualTo(400);
        var catalog = user.get("/api/games?mode=city");
        assertThat(catalog.statusCode()).isEqualTo(200);
        assertThat(catalog.body()).contains("\"mode\":\"city\"").doesNotContain("\"mode\":\"museum\"");
        assertThat(catalog.body()).doesNotContain("answer", "latitude", "longitude", "aiGenerated");
    }
}
```

Also cover safe details, unavailable/incomplete content, real City site validation,
production demo exclusion, complete snapshots, and idempotent opt-in
fixtures preserving existing rows and lobbies.

- [x] Implement relational `prepared_games`, `prepared_threads`,
  `prepared_locations`, `prepared_questions`, `prepared_answer_options`.
  Games have UUID IDs, positive version, mode FK, title/description,
  availability and demo flags. Questions have prompt, answer, explanation and
  provenance; options retain text and correctness. Questions
  belong to a game and optionally a City location. Locations retain private
  coordinates, arrival radius, clue and site validation.
  Use `title`, `description`, `prompt`, `answer`, `explanation`, `provenance` and `text`
  column names; the lifecycle tests may exercise freezing via SQL updates.
  Persist ordered children without Hibernate multiple-bag fetch failures.

```java
public PreparedGame requireAvailable(UUID gameId, int version) {
    PreparedGame game = games.findWithContentById(gameId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Game unavailable"));
    if (game.version() != version || !game.available() || !game.isComplete()
            || (production && game.demo())) {
        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Game unavailable");
    }
    return game;
}
```

`PreparedGameRepository.findWithContentById(UUID)` returns `Optional<PreparedGame>`
with content fetched; `production` reflects prod/production profiles.
`isComplete()` validates both languages, correct answer/options, provenance,
City 2+1 structure and real-site validation, or Museum's five questions.

- [x] Implement GET `/api/games?mode=city|museum` and GET `/api/games/{id}`.
  Seed complete fictional demo definitions only under
  `local & prepared-game-fixtures & !prod & !production`.
  Use demo game IDs `30000000-0000-0000-0000-000000000001` (City) and
  `30000000-0000-0000-0000-000000000002` (Museum), version 1.
  Existing game rows are skipped without changes; log meaningful skips.
- [x] Self-review owned files; return IMPLEMENTED_UNVERIFIED with exact file list,
  tests added and concerns. Do not run Maven, edit shared files, or commit.

### Task 2: Private lobby lifecycle (Stories 2.3-2.6)

**Owned files:**
- Existing Lobby and LobbyMembership entities and their repositories.
- Existing AccountRepository, preserving its nested role entity graphs.
- Existing lobby fixture configuration only where new membership fields require it.
- New lifecycle controllers/services/implementations and safe DTOs.
- PlaySession entity/repository and strongly typed immutable session snapshot.
- `resources/db/changelog/sql/lobby-lifecycle.sql`.
- `test/java/com/athensgame/platform/LobbyLifecycleIntegrationTest.java`.

**Consumes:** PreparedGameService and entity/snapshot methods above.
**Produces:** Complete create/details, invitation/join, readiness and start APIs.

- [x] Write focused real-PostgreSQL tests, including:

```java
@Test
void creationDerivesMembershipAndAuthority() throws Exception {
    String database = createDatabase();
    try (var context = start(database, "local", "prepared-game-fixtures")) {
        var user = login(context, "user@athens.test");
        var created = user.post("/api/lobbies",
                "{\"gameId\":\"30000000-0000-0000-0000-000000000001\",\"version\":1}");
        assertThat(created.statusCode()).isEqualTo(201);
        UUID lobbyId = responseId(created);
        assertThat(user.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(200);
        var admin = login(context, "admin@athens.test");
        assertThat(admin.get("/api/lobbies/" + lobbyId).statusCode()).isEqualTo(404);
    }
}
```

Cover invalid settings/authority fields and rollback, multiple City/one Museum
memberships, concurrent creations/joins, capacity and private invitation access,
idempotent joins, automatic Museum readiness, own-only City readiness,
unready/non-GM starts, readiness/start races, one immutable session, unchanged
deadline on retries/restart, and snapshot immunity to subsequent source changes.

- [x] Extend entities and additive SQL without changing current baseline types.
  Preserve old constructors and listable fixtures without selected content.
  Add selected prepared-game/version and follow-up setting to lobbies,
  persisted unique invitation token, membership readiness and Team number,
  and one play session per lobby with JSONB snapshot/start/deadline.
  Global ADMIN never bypasses membership.

```java
// Start while account and lobby rows are locked in that order:
PreparedGameSnapshot content = preparedGames.freezeAvailable(lobby.gameId(), lobby.gameVersion());
OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);
OffsetDateTime deadline = startedAt.plusMinutes(30);
// Save content plus actual settings/participants, and PLAYING status, in one transaction.
// An existing session is returned before creating another or recomputing timestamps.
```

Concrete lobby accessors/mutators and snapshot record layout are task-owned.
Enforce the existing Museum unique index and account-before-lobby row locking.
No broad database-exception-to-success/conflict fallback.

- [x] Implement endpoints from the design. Creation accepts only `gameId`,
  `version`, optional `followUpsEnabled`; omitted follow-ups default true for
  City, false for Museum, and Museum true is invalid. Join accepts only
  `invitationToken`; readiness accepts only `ready`. Explicitly reject
  identity/authority/unsupported fields. Start accepts no settings or identity.
  Use 400 invalid input, 404 unavailable/inaccessible resources, 409 state conflicts.
- [x] Self-review owned files; return IMPLEMENTED_UNVERIFIED with exact file list,
  tests added and concerns. Do not run Maven, edit catalog/shared files, or commit.

## Orchestrator integration

- [x] Supply shared test support while workers implement disjoint domains.
- [x] Append the two SQL changesets in dependency order; preserve all other changes.
- [x] Run Java 25 Maven verify with the existing Docker/Testcontainers environment.
- [x] Review integrated spec compliance and correctness; resolve covering-test failures.
- [x] Update directly related documentation and commit only requested backend/docs changes.

Final verification: Java 25 `./mvnw -B verify` passed with 42 tests, zero
failures/errors/skips, and successful executable JAR packaging. Catalog and
lifecycle reviews were resolved before this integrated run.
