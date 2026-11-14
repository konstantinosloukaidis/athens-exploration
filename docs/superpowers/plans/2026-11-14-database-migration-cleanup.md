# Liquibase Baseline Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Flyway-aware migration setup with one idempotent Liquibase PostgreSQL baseline that preserves existing application data.

**Architecture:** `db.changelog-master.yaml` will contain one changeset that runs a consolidated SQL baseline. The baseline creates missing schema objects and seeds only missing demo accounts/roles; JPA continues validating the resulting schema. Integration tests will verify fresh setup, replay against existing data, restart persistence, and lobby constraints.

**Tech Stack:** Java 25, Spring Boot, Liquibase, JPA, PostgreSQL, Maven Wrapper, Testcontainers.

## Global Constraints

- The baseline must not delete existing sessions or overwrite existing account, role, lobby, or membership data.
- JPA remains in `validate` mode, so incompatible mappings fail startup rather than triggering automatic schema changes.
- This is a PostgreSQL baseline, not a Flyway-history conversion.
- It does not repair partial or structurally incompatible schemas; JPA validation remains the startup guard.
- No database volume or stored data is to be deleted.
- Preserve unrelated existing worktree changes; do not stage or commit unrelated files.

---

### Task 1: Replace migration-history tests with baseline behavior tests

**Files:**
- Modify: `backend/src/test/java/com/athensgame/platform/PlatformIntegrationTest.java`

**Interfaces:**
- Produces: `baselineChangeCount(Connection)` returns the number of `platform-schema` rows in `public.databasechangelog`.

- [ ] **Step 1: Change the restart test to assert the single baseline changeset**

In `readinessAndMigrationsSurviveApplicationRestart`, replace `migrationCount(connection)` and `lobbyMigrationCount(connection)` assertions with `baselineChangeCount(connection) == 1`. Keep the six-table schema assertion and its second-startup assertion. Remove the query that checks `public.flyway_schema_history`.

Add or replace the helper with:

```java
private int baselineChangeCount(Connection connection) throws Exception {
    try (var statement = connection.createStatement();
         var result = statement.executeQuery("""
                 SELECT count(*) FROM public.databasechangelog
                 WHERE id = 'platform-schema'
                 """)) {
        result.next();
        return result.getInt(1);
    }
}
```

- [ ] **Step 2: Add a replay test that protects account and session rows**

Add `databaseBaselineCanBeReappliedWithoutOverwritingExistingRows`. Start a fresh database once, insert a non-demo account and role, a JDBC session with a future expiry, and a lobby/membership with non-default progress. Remove only the `platform-schema` row from `public.databasechangelog`, then restart the application so Liquibase replays the baseline against existing tables. Assert the account hash, role, session principal, lobby title/status, and membership active flag are unchanged and `baselineChangeCount(connection)` is `1`.

Use fixed UUIDs distinct from demo IDs and this SQL for the records:

```java
statement.execute("""
        INSERT INTO athens.accounts (id, email, password_hash)
        VALUES ('00000000-0000-0000-0000-000000000901',
                'preserved@athens.test', 'preserved-hash')
        """);
statement.execute("""
        INSERT INTO athens.account_roles (account_id, role)
        VALUES ('00000000-0000-0000-0000-000000000901', 'ADMIN')
        """);
long now = System.currentTimeMillis();
try (var session = connection.prepareStatement("""
        INSERT INTO athens.spring_session
            (primary_id, session_id, creation_time, last_access_time,
             max_inactive_interval, expiry_time, principal_name)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """)) {
    session.setString(1, "00000000-0000-0000-0000-000000000901");
    session.setString(2, "00000000-0000-0000-0000-000000000902");
    session.setLong(3, now);
    session.setLong(4, now);
    session.setInt(5, 3600);
    session.setLong(6, now + 3_600_000);
    session.setString(7, "preserved@athens.test");
    session.executeUpdate();
}
insertLobby(connection, UUID.fromString("00000000-0000-0000-0000-000000000903"),
        "CITY", "Preserved progress", "PLAYING", 2, OffsetDateTime.now());
insertMembership(connection, UUID.fromString("00000000-0000-0000-0000-000000000903"),
        UUID.fromString("00000000-0000-0000-0000-000000000901"), "CITY", false, false);
statement.execute("""
        DELETE FROM public.databasechangelog WHERE id = 'platform-schema'
        """);
```

- [ ] **Step 3: Remove tests and helpers whose only purpose is legacy Flyway history**

Delete `adoptsFlywayHistoryWithoutReexecutingAndPreservesAuthenticatedSession`, `rejectsCorruptedFlywayHistoryWithoutChangingIt`, and their `createLegacyFlywayDatabase`, `createFlywayHistoryTable`, `flywayChecksum`, and `legacyMigrationCount` helpers. Remove the V5-only `packageRefactorExpiresExistingSessionsWithoutResettingAccounts` test; session preservation is now covered by the replay test and `jdbcSessionSurvivesBackendRestart`.

Replace remaining `migrationCount` assertions in `invalidMigrationFailsStartupAndPreservesPriorData` and `changedLiquibaseChangelogFailsWithoutReapplyingChanges` with `baselineChangeCount`. Rename temporary SQL files to `broken-schema.sql` and `probe.sql`, and use changeset IDs `invalid-schema` and `probe` instead of version-style names. Update `schemaValidationRejectsDriftWithoutResettingAccounts` to start the Liquibase baseline, drop `athens.accounts.created_at`, and then assert that startup fails while both demo accounts remain. Remove the `createLegacyFlywayDatabase`-dependent setup and its helper methods. Remove the now-unused `CRC32` import; keep `StandardCharsets`, which is still used by the URL-encoding helper.

- [ ] **Step 4: Run the focused database tests and confirm the new assertions fail before implementation**

Run from `backend`:

```bash
./mvnw -B '-Dtest=PlatformIntegrationTest#readinessAndMigrationsSurviveApplicationRestart+databaseBaselineCanBeReappliedWithoutOverwritingExistingRows' test
```

Expected: the tests fail because the current changelog has no `platform-schema` changeset; Docker must be available for PostgreSQL Testcontainers.

### Task 2: Add the single idempotent Liquibase baseline

**Files:**
- Modify: `backend/src/main/resources/db/changelog/db.changelog-master.yaml`
- Create: `../../../backend/src/main/resources/db/changelog/sql/platform-schema.sql`
- Delete: `backend/src/main/resources/db/changelog/legacy-flyway-validation.sql`
- Delete: `backend/src/main/resources/db/migration/V1__initialize_platform_schema.sql`
- Delete: `backend/src/main/resources/db/migration/V2__create_accounts.sql`
- Delete: `backend/src/main/resources/db/migration/V3__create_http_sessions.sql`
- Delete: `backend/src/main/resources/db/migration/V4__persist_account_roles.sql`
- Delete: `backend/src/main/resources/db/migration/V5__expire_sessions_after_package_refactor.sql`
- Delete: `backend/src/main/resources/db/migration/V6__seed_default_accounts.sql`
- Delete: `backend/src/main/resources/db/migration/V7__create_lobbies.sql`

**Interfaces:**
- Consumes: `platform-schema.sql` is the SQL resource run by Liquibase.
- Produces: one Liquibase changeset with id `platform-schema` and author `athens`.

- [ ] **Step 1: Replace the master changelog with one SQL-backed changeset**

Use this minimal changelog:

```yaml
databaseChangeLog:
  - changeSet:
      id: platform-schema
      author: athens
      changes:
        - sqlFile:
            path: platform-schema.sql
            relativeToChangelogFile: true
            splitStatements: true
```

- [ ] **Step 2: Consolidate the existing PostgreSQL DDL into an idempotent baseline**

Create `platform-schema.sql` with the current account, session, role, and lobby schema. Use `CREATE SCHEMA IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, and `CREATE [UNIQUE] INDEX IF NOT EXISTS` so an already-compatible schema is left intact. Preserve the existing constraints and index names, including `lobby_memberships_lobby_mode_fk`, `lobby_memberships_unique_account_lobby`, `lobby_memberships_active_game_master`, `lobby_memberships_one_current_museum`, and `lobby_memberships_one_game_master`.

Keep the baseline's SQL statements in this order so references resolve:

1. Create schema `athens`.
2. Create `athens.accounts` with `id UUID PRIMARY KEY`, `email VARCHAR(320) NOT NULL UNIQUE`, `password_hash VARCHAR(60) NOT NULL`, and `created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`.
3. Create `athens.account_roles` with `account_id` as a cascading FK to accounts and the `USER`/`ADMIN` role check.
4. Create `athens.spring_session` and `athens.spring_session_attributes`, preserving their current columns, primary/foreign keys, and four session indexes.
5. Create `athens.lobbies` with the current `CITY`/`MUSEUM`, `WAITING`/`PLAYING`, positive-capacity checks, and unique `(id, mode)`.
6. Create `athens.lobby_memberships` with its account and `(lobby_id, mode)` foreign keys, unique `(account_id, lobby_id)`, and active-game-master check; then create its three existing indexes.
7. Insert the two existing demo accounts and their roles with the current `ON CONFLICT ... DO NOTHING` behavior.

Do not include the V5 session deletion. Do not update or replace existing password hashes, roles, lobby rows, or membership rows.

- [ ] **Step 3: Delete the obsolete changelog support and versioned SQL files**

Remove the legacy validator and V1–V7 resources listed above. Do not change `spring.jpa.hibernate.ddl-auto: validate`, the Liquibase dependency, or the Liquibase configuration in `application.yaml`.

- [ ] **Step 4: Run the focused tests and verify migration references are gone**

From `backend`, run:

```bash
./mvnw -B '-Dtest=PlatformIntegrationTest#readinessAndMigrationsSurviveApplicationRestart+databaseBaselineCanBeReappliedWithoutOverwritingExistingRows+invalidMigrationFailsStartupAndPreservesPriorData+changedLiquibaseChangelogFailsWithoutReapplyingChanges+lobbyConstraintsAllowMultipleCityMembershipsButRejectDuplicateCurrentMuseumMemberships' test
```

Then run from the repository root:

```bash
rg -n -i 'flyway|V[1-7]__' README.md backend/src/main backend/src/test
```

Expected: no matches. If a match remains, remove only the obsolete migration/history behavior; do not remove unrelated Liquibase validation or JPA schema-validation coverage.

### Task 3: Update database documentation and run full verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Documents: one Liquibase baseline, non-destructive behavior, and JPA validation.

- [ ] **Step 1: Replace the old migration explanation**

In the database section, replace the V1–V7/Flyway-adoption description with a short statement that Liquibase applies one idempotent PostgreSQL baseline, existing rows and sessions are preserved, and JPA validates mappings at startup. Remove the V5 session-expiration paragraph. Keep the existing personal-lobbies API documentation unchanged.

- [ ] **Step 2: Run the full backend verification**

From `backend`, run:

```bash
./mvnw -B verify
```

Expected: all backend tests pass, including the PostgreSQL-backed integration suite. Docker is required; do not skip the integration suite if Docker is unavailable.

- [ ] **Step 3: Review the final diff without staging unrelated work**

Run:

```bash
git --no-pager diff -- README.md backend/pom.xml backend/src/main/resources/application.yaml backend/src/main/resources/db backend/src/test/java/com/athensgame/platform/PlatformIntegrationTest.java
git status --short
```

Confirm that the diff is limited to the baseline, its tests, and database documentation; existing unrelated edits remain untouched and unstaged.
