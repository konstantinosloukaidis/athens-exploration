# Sequence-generated domain IDs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Athens domain UUID identifiers with PostgreSQL sequence-generated `BIGINT` IDs, Java `Long` mappings, and numeric mobile/API identifiers.

**Architecture:** Each standalone domain table owns a PostgreSQL sequence; Hibernate uses the same sequence with allocation size one. Propagate `Long` through the backend contract and `number` through the mobile contract, while preserving UUID strings for Spring Session and invitation tokens.

**Tech Stack:** PostgreSQL 18, Liquibase SQL changelog, Java 25, Spring Boot 4.1.2, Spring Data JPA/Hibernate, Maven, TypeScript, Expo SDK 58.

## Global Constraints

- Edit the existing SQL scripts in place; do not add a schema migration file.
- This is a clean-schema change. Existing databases and stored IDs are out of scope and must be recreated rather than upgraded.
- Keep Spring Session's `CHAR(36)` identifiers and lobby invitation tokens as UUID strings; neither is a domain entity ID.
- Serialize domain IDs as JSON numbers.
- Mobile validation uses Node.js `>=22.13.0`.
- Do not alter the user's existing edits in `mobileapp/app/lobbies/join.tsx` or `mobileapp/src/features/lobbies/JoinLobbyScreen.tsx`.

---

### Task 1: Migrate the database and backend ID contract

**Files:**
- Modify `backend/src/main/resources/db/changelog/sql/platform-schema.sql`
- Modify `backend/src/main/resources/db/changelog/sql/prepared-games.sql`
- Modify `backend/src/main/resources/db/changelog/sql/lobby-lifecycle.sql`
- Modify `backend/src/main/resources/db/changelog/sql/dev-sample-lobbies.sql`
- Modify all 13 files under `backend/src/main/java/com/athensgame/platform/entities/`: `Account.java`, `AccountRole.java`, `Lobby.java`, `LobbyMembership.java`, `LobbyState.java`, `Mode.java`, `PlaySession.java`, `PreparedAnswerOption.java`, `PreparedGame.java`, `PreparedLocation.java`, `PreparedQuestion.java`, `PreparedThread.java`, `Role.java`
- Modify all 11 files under `backend/src/main/java/com/athensgame/platform/repositories/`: `AccountRepository.java`, `LobbyMembershipRepository.java`, `LobbyRepository.java`, `LobbyStateRepository.java`, `ModeRepository.java`, `PlaySessionRepository.java`, `PreparedAnswerOptionRepository.java`, `PreparedGameRepository.java`, `PreparedLocationRepository.java`, `PreparedQuestionRepository.java`, `PreparedThreadRepository.java`
- Modify all 10 files under `backend/src/main/java/com/athensgame/platform/models/`: `AccountIdentity.java`, `AccountSummary.java`, `AccountUserDetails.java`, `LobbyLifecycleRequests.java`, `LobbyLifecycleViews.java`, `LobbySummary.java`, `PlaySessionSnapshot.java`, `PreparedGameDetails.java`, `PreparedGameSnapshot.java`, `PreparedGameSummary.java`
- Modify all 9 files under `backend/src/main/java/com/athensgame/platform/services/`: `LobbyLifecycleService.java`, `LobbyService.java`, `PreparedGameService.java`, `impl/LobbyLifecycleServiceImpl.java`, `impl/LobbyServiceImpl.java`, `impl/PreparedGameServiceImpl.java`, `lobby/LobbyLocator.java`, `lobby/MuseumMembershipGuard.java`, `lobby/PlaySessionFactory.java`
- Modify `backend/src/main/java/com/athensgame/platform/controllers/LobbyLifecycleController.java`
- Modify `backend/src/main/java/com/athensgame/platform/controllers/PreparedGamesController.java`
- Modify `backend/src/main/java/com/athensgame/platform/configurations/LobbyFixturesConfiguration.java`
- Modify `backend/src/main/java/com/athensgame/platform/configurations/PreparedGameFixturesConfiguration.java`
- Modify `backend/src/test/java/com/athensgame/platform/PlatformIntegrationTest.java`
- Modify `backend/src/test/java/com/athensgame/platform/PreparedGameIntegrationTest.java`
- Modify `backend/src/test/java/com/athensgame/platform/LobbyLifecycleIntegrationTest.java`
- Modify `backend/src/test/java/com/athensgame/platform/Epic2IntegrationSupport.java`

**Interfaces:**
- Consumes: The approved design in `docs/superpowers/specs/2026-11-15-sequence-long-ids-design.md`.
- Produces: Every standalone domain ID and FK is `Long`/`BIGINT`; JPA entities generate IDs from the matching table sequence; backend JSON domain IDs are numeric. `account_role.account_id` remains the account PK/FK. Session IDs and invitation tokens remain strings.

- [ ] **Step 1: Add failing schema and API ID assertions**

  In `PlatformIntegrationTest.readinessAndMigrationsSurviveApplicationRestart`,
  assert that representative entity and FK columns are PostgreSQL `bigint`.
  For example:

  ```java
  try (var result = connection.createStatement().executeQuery("""
          SELECT data_type FROM information_schema.columns
          WHERE table_schema = 'athens' AND table_name = 'lobbies' AND column_name = 'id'
          """)) {
      assertThat(result.next()).isTrue();
      assertThat(result.getString(1)).isEqualTo("bigint");
  }
  ```

  In the catalog and lobby lifecycle integration tests, assert JSON IDs are
  decimal numbers (not quoted UUID strings), and assert an invitation token
  remains a string. Run the focused backend tests before implementation:

  ```bash
  ./mvnw -q -Dtest=PlatformIntegrationTest,PreparedGameIntegrationTest,LobbyLifecycleIntegrationTest test
  ```

  Expected: FAIL on UUID schema/API IDs.

- [ ] **Step 2: Convert PostgreSQL IDs and seeded references**

  In the four existing SQL scripts, declare one sequence per standalone ID:
  `accounts_id_seq`, `roles_id_seq`, `game_modes_id_seq`,
  `lobby_statuses_id_seq`, `lobbies_id_seq`, `lobby_memberships_id_seq`,
  `prepared_games_id_seq`, `prepared_threads_id_seq`,
  `prepared_locations_id_seq`, `prepared_questions_id_seq`,
  `prepared_answer_options_id_seq`, and `play_sessions_id_seq`.
  Define each PK as `BIGINT PRIMARY KEY DEFAULT
  nextval('athens.<table>_id_seq')`; use increment one. Change all dependent
  FK columns, including composite FKs and `selected_game_id`, to `BIGINT`.
  Leave `spring_session` and invitation-token columns unchanged.

  Remove UUID literals from seed inserts. Seed game modes with generated IDs
  in the existing CITY-then-MUSEUM order so the partial Museum index continues
  to refer to the generated MUSEUM ID (`2`) on a fresh schema. Rewrite local
  sample lobby/membership inserts to resolve referenced rows by their seeded
  names/titles rather than UUID literals. Preserve all existing constraints
  and seed values.

- [ ] **Step 3: Map entity IDs and relationships to sequences**

  For each standalone entity, use a `Long` ID and the matching sequence:

  ```java
  @Id
  @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "lobbies_id_gen")
  @SequenceGenerator(
          name = "lobbies_id_gen", sequenceName = "lobbies_id_seq",
          schema = "athens", allocationSize = 1)
  private Long id;
  ```

  Apply the pattern to all 12 standalone IDs. Change `AccountRole.accountId`
  and all ID-valued entity relationships/columns to `Long`. Remove constructor
  ID parameters and `UUID.randomUUID()` calls for generated domain records.
  Remove `Persistable<UUID>` from `PreparedGame` if no longer needed after
  generated IDs are used.

- [ ] **Step 4: Propagate Long through backend entry points and fixture setup**

  Change repository key types and UUID-valued query parameters/returns to
  `Long`, including `findLobbyIdByInvitationToken` while keeping its token
  argument a `String`. Change service/controller path IDs, request/response
  records, account principal IDs, snapshots, and participant IDs to `Long`.
  Keep `JoinLobby` invitation-token fields as `String`.

  Update `LobbyFixturesConfiguration` and
  `PreparedGameFixturesConfiguration` to let persistence assign IDs. Preserve
  fixture idempotence by checking the fixture's existing natural key/title,
  not by assigning a UUID or caller-chosen primary key.

- [ ] **Step 5: Update backend integration coverage for numeric IDs**

  Replace domain UUID constants and parameters in the four listed test files
  with generated `long`/`Long` IDs. In `Epic2IntegrationSupport`, parse numeric
  JSON `id` values instead of matching a UUID string. Update raw JDBC calls to
  use generated IDs and `setLong`; keep UUIDs used only for database names,
  passwords, invitation tokens, and Spring Session values.

  Assert that generated IDs are non-null numeric API values, that game/lobby/
  account FKs resolve correctly, and that session and invitation UUID strings
  still work. Update fixture assertions to locate generated fixture IDs by
  title or response data rather than hard-coded UUIDs.

- [ ] **Step 6: Run backend integration tests**

  Run from `backend/`:

  ```bash
  ./mvnw -q -Dtest=PlatformIntegrationTest,PreparedGameIntegrationTest,LobbyLifecycleIntegrationTest test
  ```

  Expected: PASS against fresh Testcontainers PostgreSQL databases, including
  Liquibase startup, generated ID persistence, FK constraints, fixture
  idempotence, numeric JSON IDs, and unchanged session/token behavior.

### Task 2: Propagate numeric IDs through the mobile client

**Files:**
- Modify `mobileapp/src/models/account.ts`
- Modify `mobileapp/src/models/game.ts`
- Modify `mobileapp/src/models/lobby.ts`
- Modify `mobileapp/src/api/games.ts`
- Modify `mobileapp/src/api/lobbies.ts`
- Modify `mobileapp/app/lobbies/create.tsx`
- Modify `mobileapp/app/lobbies/settings/[gameId].tsx`
- Modify related tests in `mobileapp/tests/api/client.test.cjs`, `mobileapp/tests/navigation/apiRoutes.test.cjs`, `mobileapp/tests/games/catalogState.test.cjs`, `mobileapp/tests/games/settings.test.cjs`, and `mobileapp/tests/auth/session.test.cjs`

**Interfaces:**
- Consumes: Backend numeric ID JSON fields from Task 1.
- Produces: Account, game, lobby, participant, and play-session IDs typed as `number`; UUID invitation tokens remain `string`.

- [ ] **Step 1: Add a failing numeric route-parameter test**

  Update `tests/navigation/apiRoutes.test.cjs` so the settings route receives
  a numeric route string such as `gameId: String(game.id)`, calls
  `GamesApi.details` with the parsed number, and does not redirect to the
  catalog. Run the focused test:

  ```bash
  node --test tests/navigation/apiRoutes.test.cjs
  ```

  Expected: FAIL because the current route accepts only UUID-shaped IDs.

- [ ] **Step 2: Change domain model and API method types**

  Set `GameId = number`; change all domain `id`, `accountId`,
  `playSessionId`, and `CreateLobbyRequest.gameId` fields to `number`
  (nullable fields remain nullable). Change `GamesApi.details(id)` to accept a
  `number` and interpolate its decimal representation into the URL. Keep
  `join(invitationToken: string)` and token models unchanged.

- [ ] **Step 3: Convert Expo route parameters back to numbers**

  Expo route params remain strings. In `create.tsx`, parse a single numeric
  `gameId` route parameter before comparing it with `PreparedGame.id` or
  calling `selectGame`. In `settings/[gameId].tsx`, replace the UUID regex
  with validation for a positive safe integer, redirecting invalid/missing
  parameters to `/lobbies/create`; pass the parsed number to `GamesApi.details`.

- [ ] **Step 4: Update mobile tests and verify**

  Change ID fixtures in the listed tests to numeric values and assert that
  numeric IDs pass through catalog selection, details URL construction, lobby
  creation, and settings navigation. Keep invitation-token test values as
  strings.

  Run from `mobileapp/`:

  ```bash
  npm run typecheck
  node --test tests/components/UI.test.cjs tests/games/*.test.cjs tests/navigation/*.test.cjs tests/api/*.test.cjs tests/lobbies/*.test.cjs tests/auth/*.test.cjs
  ```

  Expected: PASS with no string-ID type errors and no changes to join-token behavior.

### Task 3: Verify the complete clean-schema contract

**Files:**
- Verify all files changed in Tasks 1 and 2; make fixes only in those files.

**Interfaces:**
- Consumes: Numeric IDs across PostgreSQL, JPA, JSON, and TypeScript.
- Produces: A passing backend integration suite and a successful mobile iOS export.

- [ ] **Step 1: Run the full backend suite**

  Run from `backend/`:

  ```bash
  ./mvnw test
  ```

  Expected: PASS; Testcontainers uses disposable fresh databases only.

- [ ] **Step 2: Export the mobile iOS app**

  Run from `mobileapp/`:

  ```bash
  npx expo export --platform ios
  ```

  Expected: PASS with numeric route/API IDs and no type or bundling errors.

- [ ] **Step 3: Review the final change set**

  Run `git diff --check` and inspect `git status --short`. Confirm only the
  approved ID migration files are changed by this work, the SQL changes are
  confined to the existing four scripts, and the user's two pre-existing
  mobile edits remain untouched.
