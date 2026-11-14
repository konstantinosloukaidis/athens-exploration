# Database migration cleanup

## Goal

Remove the legacy Flyway compatibility machinery and reduce database setup to a
small Liquibase changelog, without deleting existing application data.

## Design

Keep Liquibase and JPA schema validation. Replace the Flyway-aware changelog and
the V1–V6 SQL files with one Liquibase changeset that runs a consolidated,
idempotent PostgreSQL baseline SQL file. The baseline creates the `athens`
schema, account and session tables, lobby tables, indexes and constraints when
they are missing. Demo accounts and roles are inserted only when absent.

The baseline must not delete existing sessions or overwrite existing account,
role, lobby, or membership data. Compatible existing databases start without
requiring or inspecting Flyway history; Liquibase records the new baseline
changeset normally. JPA remains in `validate` mode, so incompatible mappings
fail startup rather than triggering automatic schema changes.

Remove Flyway history/checksum validation, old migration files, and
Flyway-specific test and README behavior. Update integration tests to cover
fresh startup, restart persistence, idempotent application to a populated
compatible schema, and lobby constraints. Keep tests for unrelated application
behavior unchanged.

## Alternatives

- Keep the ordered SQL changesets and remove only Flyway validation: safest for
  old Liquibase checksums, but retains the migration files and complexity.
- Remove Liquibase and let Hibernate generate/update the schema: smaller setup,
  but relinquishes explicit schema control and is not selected.

## Scope and compatibility

This is a PostgreSQL baseline, not a Flyway-history conversion. It preserves
existing rows and works with compatible existing schemas by using
`IF NOT EXISTS`/conflict-safe inserts. It does not repair partial or structurally
incompatible schemas; JPA validation remains the startup guard. No database
volume or stored data is to be deleted.

## Verification

Run the backend PostgreSQL-backed integration suite. Verify that:

- a fresh database starts with the complete schema and demo accounts;
- a second startup leaves schema and data intact;
- existing compatible account/session rows survive baseline application;
- lobby constraints still reject invalid memberships;
- integration tests and documentation contain no Flyway migration/history
  workflow.
