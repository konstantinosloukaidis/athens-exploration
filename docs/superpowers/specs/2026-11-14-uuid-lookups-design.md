# UUID lookup tables

## Approved direction

Finish the user's UUID-based role lookup design and apply it consistently to
game modes and lobby statuses. This is a database correction, not continuation
of Epic 2. Keep the existing branch, frontend work, API strings, session principal
and authentication behavior unchanged.

## Schema and JPA

- Lookup tables: `roles`, `game_modes`, `lobby_statuses`; each has a UUID primary
  key and a unique name. Seed the existing supported values with stable IDs.
- `account_role` links an account to `roles.id`, matching the user's draft.
  Preserve the existing one-role-per-account rule.
- Lobbies reference mode and status UUIDs. Memberships reference mode UUIDs,
  with a composite FK ensuring membership mode matches its lobby.
- Map lookup entities through JPA relationships. Public DTOs and authorities
  retain their existing names; fetching related lookup names must not introduce
  extra queries into personal-lobby listing.
- No categorical `CHECK ... IN` constraints. Keep independent capacity and
  active-GM integrity checks.

## Membership indexes

Keep the unique account/lobby pair and one-GM-per-lobby constraint. Keep Museum
uniqueness as a partial unique index over account ID and active membership,
using the stable seeded MUSEUM lookup UUID. Document that ID beside the predicate;
it is a reference-data identifier, not an arbitrary participant/lobby ID.
Adapt the active-member access index to the UUID mode column.

## Migration and preservation

Complete the manually edited baseline for fresh databases. It must not create
database users or embed credential provisioning.

Add an upgrade changeset for the previously committed text-column schema.
Preserve account IDs, password hashes, role names, sessions, lobbies, membership
IDs and activity/GM state while converting category columns and the assignment
table. Preserve pre-existing category values in lookup rows rather than silently
deleting or coercing data. Invalid/inconsistent relationships must fail explicitly.

Accept only the specifically calculated previous baseline checksum when needed
to recognize an existing installation; never disable checksum validation broadly.
The new upgrade changeset must handle both fresh UUID schemas and existing text
schemas safely. No database resets or shared-runtime writes during verification.

## Validation

Use real PostgreSQL tests to verify:

- lookup UUIDs exist and invalid FK references are rejected;
- an additional role can be added through reference data without SQL enumeration;
- Museum uniqueness, GM constraints, mode consistency and one-query listing remain;
- upgrading populated text-column state preserves data and authenticated sessions;
- fresh startup and repeated startup succeed without duplicate seeds;
- the existing authentication, authorization and session suite still passes.

Review and commit only this correction's files; leave parallel frontend changes
and unrelated planning untouched.
