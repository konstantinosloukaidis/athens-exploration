# UUID Lookups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete UUID role, mode and status lookups without losing data or changing the API.

**Architecture:** Lookup entities are referenced by UUID foreign keys. Preserve the user's singular `account_role` assignment table. Keep public enum/string values and session serialization unchanged, with explicit eager lookup fetching for one-query lobby reads.

**Tech Stack:** Java 25, Spring Boot 4.1.2, Spring Data JPA, Liquibase, PostgreSQL 18.7.

## Global Constraints

- Approved design: [UUID lookup tables](../specs/2026-11-14-uuid-lookups-design.md).
- Application root: `/Users/kloukaidis002/IdeaProjects/athens-big-escape-room`.
- Stay on the current branch; no frontend edits, database resets or shared-runtime writes.
- No categorical `CHECK ... IN` constraints or migration-embedded database credentials.
- Preserve account/password/role/session/lobby/membership data and public DTO values.
- No new dependencies; retain the existing layers and native IntelliJ execution.
- Execute as one cohesive task: the schema and JPA mappings cannot ship separately.

---

## Task 1: Convert category references end-to-end

### Files

Create:
- `backend/src/main/java/com/athensgame/platform/entities/Role.java`
- `backend/src/main/java/com/athensgame/platform/entities/Mode.java`
- `backend/src/main/java/com/athensgame/platform/entities/LobbyState.java`
- `backend/src/main/java/com/athensgame/platform/repositories/ModeRepository.java`
- `backend/src/main/java/com/athensgame/platform/repositories/LobbyStateRepository.java`
- `backend/src/main/resources/db/changelog/sql/uuid-lookups.sql`

Modify:
- `backend/src/main/resources/db/changelog/sql/platform-schema.sql`
- `backend/src/main/resources/db/changelog/db.changelog-master.yaml`
- `backend/src/main/java/com/athensgame/platform/entities/AccountRole.java`
- `backend/src/main/java/com/athensgame/platform/entities/Lobby.java`
- `backend/src/main/java/com/athensgame/platform/entities/LobbyMembership.java`
- `backend/src/main/java/com/athensgame/platform/repositories/AccountRepository.java`
- `backend/src/main/java/com/athensgame/platform/repositories/LobbyRepository.java`
- `backend/src/main/java/com/athensgame/platform/repositories/LobbyMembershipRepository.java`
- `backend/src/main/java/com/athensgame/platform/services/impl/LobbyServiceImpl.java`
- `backend/src/main/java/com/athensgame/platform/configurations/LobbyFixturesConfiguration.java`
- `backend/src/test/java/com/athensgame/platform/PlatformIntegrationTest.java`
- `README.md`

### Interfaces

- `Role`, `Mode`, `LobbyState`: UUID `id()` and String `name()` accessors, protected JPA constructors.
- `ModeRepository.findByName(String name): Optional<Mode>`.
- `LobbyStateRepository.findByName(String name): Optional<LobbyState>`.
- Keep `AccountRole.role(): String`; delegate to the related Role name.
- Keep `Lobby.mode(): GameMode` and `Lobby.status(): LobbyStatus`; map lookup names to the existing domain enums.
- Add `Lobby.modeReference(): Mode` for membership construction.
- New lobby constructor: `Lobby(UUID id, Mode mode, String title, LobbyState status, int capacity)`.
- New membership constructor: `LobbyMembership(UUID id, Lobby lobby, UUID accountId, boolean active, boolean gameMaster)`; derive mode reference from the lobby.
- Lobby repository:
  `findDistinctByMembershipsAccountIdAndMembershipsActiveTrueAndMode_NameOrderByCreatedAtDescIdAsc(UUID accountId, String modeName): List<Lobby>`.
- Membership repository:
  `existsByAccountIdAndMode_NameAndActiveTrue(UUID accountId, String modeName): boolean`.

- [ ] **Step 1: Add focused failing lookup tests**

In the existing integration file add `lookupReferencesRejectUnknownIdsAndAcceptNewRoles`.
Use its existing `start`, `connect`, account IDs and real PostgreSQL fixture:

```java
UUID roleId = UUID.randomUUID();
try (var statement = connection.prepareStatement("INSERT INTO athens.roles (id, name) VALUES (?, ?)")) {
    statement.setObject(1, roleId);
    statement.setString(2, "RESEARCHER");
    statement.executeUpdate();
}
try (var statement = connection.prepareStatement(
        "UPDATE athens.account_role SET role_id = ? WHERE account_id = ?")) {
    statement.setObject(1, roleId);
    statement.setObject(2, UUID.fromString("00000000-0000-0000-0000-000000000101"));
    assertThat(statement.executeUpdate()).isEqualTo(1);
}
assertThat(context.getBean(AccountService.class).loadUserByUsername("user@athens.test").roles())
        .containsExactly("RESEARCHER");
```

Also assert that random unknown role/mode/status UUID references fail with FK violations.
The test must prove reference data accepts an additional role, not only that tables exist.

Add `uuidLookupUpgradePreservesPopulatedStateAndSession`: construct compatible text-column
state with the old assignment table and a stored authenticated session, apply the upgrade,
then assert unchanged hashes/role names/member IDs/activity/GM flags and a usable cookie.
Use the unchanged `AccountUserDetails` serialization, existing HTTP/session helpers and
isolated PostgreSQL. Never build or migrate the shared database.

- [ ] **Step 2: Run the focused tests before implementation**

From `backend`:

```bash
DOCKER_HOST="$(docker context inspect --format '{{.Endpoints.docker.Host}}')" \
TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock \
JAVA_HOME="$(/usr/libexec/java_home -F -v 25)" \
./mvnw -B '-Dtest=PlatformIntegrationTest#lookupReferences*+uuidLookupUpgrade*' test
```

Expect failure because the current draft/schema/mappings do not supply consistent UUID lookups.

- [ ] **Step 3: Complete fresh schema and an additive upgrade**

Define the three lookup tables with UUID primary keys and unique, non-null names.
Preserve the user's role seed IDs ending `101`/`102`. Reserve mode IDs
`10000000-0000-0000-0000-000000000001` (CITY) and
`10000000-0000-0000-0000-000000000002` (MUSEUM); reserve status IDs with prefix
`20000000`, ending `1` (WAITING) and `2` (PLAYING).

```sql
CREATE TABLE IF NOT EXISTS athens.game_modes (
    id UUID PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE
);
```

The fresh baseline uses `account_role.role_id`, `lobbies.mode_id`,
`lobbies.status_id` and `lobby_memberships.mode_id`; all reference lookup UUIDs.
Remove credential provisioning. Retain existing account/session definitions and
default password hashes; do not generate replacement credentials.

Calculate the exact previously committed baseline checksum through Liquibase
using its unchanged source at commit `c94a4c3bd365eb4fa33194b20def65c67497c068`.
Record only that exact historical checksum in `validCheckSum` for `platform-schema`,
not `ANY`. Add the `uuid-lookups` changeset with `splitStatements: false` when
using PostgreSQL DO blocks.

The upgrade must:
1. Create and seed lookup tables safely, preserving existing supported names.
2. Import distinct legacy role/mode/status names as lookup rows using `gen_random_uuid()`
   for non-system values. Reject conflicting existing role assignments.
3. Copy old `account_roles` assignments into `account_role` by joining role names;
   remove the superseded assignment table only after successful conversion.
4. Drop old mode-dependent indexes and the old composite membership/lobby FK.
5. For existing text columns, add UUID columns, backfill by lookup name, enforce
   NOT NULL and FKs, then drop superseded columns. Fresh UUID schemas skip conversion.
6. Restore composite `(lobby_id, mode_id)` consistency, uniqueness and access indexes.

```sql
-- Stable MUSEUM reference-data ID seeded in game_modes.
CREATE UNIQUE INDEX lobby_memberships_one_current_museum
    ON athens.lobby_memberships (account_id)
    WHERE mode_id = '10000000-0000-0000-0000-000000000002'::uuid AND active;
```

Use transaction-safe conversion: errors must fail startup without deleting or coercing data.
Do not retain enum-check compatibility branches after conversion.

- [ ] **Step 4: Align JPA, fixtures and test SQL**

Map lookup references with `@ManyToOne(fetch = FetchType.LAZY)` and UUID join columns.
For example, AccountRole maps `account_role` and keeps its public accessor:

```java
@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "role_id", nullable = false)
private Role role;

public String role() {
    return role.name();
}
```

Fetch `roles.role` in both account queries. Fetch `mode`, `status` and `memberships`
in the personal-lobby query; filter mode by lookup name, not a Java enum mapped to UUID.
Keep scalar member account IDs. Resolve fixture mode/status entities by name and
fail explicitly if reference data is missing.

Update native test SQL to join role names and resolve UUIDs from mode/status names.
Keep exact API-body and one-Hibernate-statement assertions. Update fresh schema
expectations for nine application tables. Existing Museum, GM and mismatched-mode
constraint tests must still test actual rejection, not merely index existence.

- [ ] **Step 5: Verify and document**

Run focused lookup/lobby tests, then the existing full verification command above
without `-Dtest` and with `verify`. Require all tests to pass, none skipped.
Document lookup names, singular assignment table, supported stable IDs and the
data-preserving migration. Inspect the diff for secrets and accidental frontend changes.

- [ ] **Step 6: Commit only this correction**

Stage only the listed correction files and commit with a conventional message and
the required Copilot co-author trailer. No push. Leave parallel frontend/planning
changes staged or unstaged as they were.
