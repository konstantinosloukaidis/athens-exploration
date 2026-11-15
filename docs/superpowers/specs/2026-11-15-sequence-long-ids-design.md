# Sequence-generated domain IDs

## Approved direction

Replace UUID primary keys for all Athens domain tables with sequence-generated
`BIGINT` IDs, map them to Java `Long`, and expose them as numeric API/mobile
IDs. Edit the existing SQL scripts in place; do not add a schema migration file.
This is a clean-schema change. Existing databases and stored IDs are out of
scope and must be recreated rather than upgraded.

This supersedes the UUID-ID and existing-data-preservation portions of
`2026-11-14-uuid-lookups-design.md`. Keep its lookup relationships, constraints,
and authentication/session behavior except where ID types necessarily change.

## Database schema

Add a dedicated PostgreSQL sequence to each table with a standalone domain ID:
accounts, roles, game modes, lobby statuses, lobbies, lobby memberships,
prepared games, prepared threads, prepared locations, prepared questions,
prepared answer options, and play sessions. Use `BIGINT` primary and foreign
key columns with sequence defaults. Use an increment of one to match JPA
sequence allocation. `account_role.account_id` remains both its primary key and
its account foreign key; it has no independent sequence.

Update all seed data and references in the existing SQL scripts. Keep the
Museum-only membership index's behavior by giving the seeded game modes
sequence-generated IDs in a deterministic order (CITY first, MUSEUM second).
Keep Spring Session's `CHAR(36)` identifiers and lobby invitation tokens as
UUID strings; neither is a domain entity ID.

## Backend and API

Map standalone entity IDs with `Long` and JPA `GenerationType.SEQUENCE`, using
the corresponding SQL sequence and allocation size one. Propagate `Long`
through entity relationships, repositories, service methods, path parameters,
request/response records, snapshots, and fixtures. Remove application-side
UUID generation for domain records; let persistence assign IDs. Preserve UUID
usage for protocol/session values and random test strings.

Serialize domain IDs as JSON numbers. Update mobile domain models and
identifier-taking API methods to TypeScript `number`; keep UUID invitation
tokens as strings.

## Validation

Run backend tests, including integration coverage for generated IDs and
relationships. Run mobile type checking and the required iOS export. Verify
that existing SQL changesets still build a fresh database and seed/reference
relations remain correct. Do not test by migrating or resetting a shared or
existing database.
