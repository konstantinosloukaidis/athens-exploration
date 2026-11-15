# Athens History Game platform

The platform provides a PostgreSQL-backed Spring Boot API, email/password
authentication, persistent server sessions and an Expo mobile technical shell.
Gameplay, designed screens and real-user onboarding remain out of scope.

## Backend structure

The [backend package](backend/src/main/java/com/athensgame/platform/) uses these layers:

- `repositories/` -- Spring Data JPA persistence.
- `entities/` -- mapped database entities; HTTP responses use separate model DTOs.
- `services/` -- service interfaces.
- `services/impl/` -- service implementations and authentication/bootstrap logic.
- `controllers/` -- HTTP endpoints.
- `configurations/` -- Spring configuration and validated settings.
- `models/` -- account projections and the serialized session principal.

Controllers call services; services use repositories. The application entry point
remains `PlatformApplication`.

## Requirements and configuration

- Docker Desktop or a compatible local Docker Engine with Compose.
- Java 25 LTS, Spring Boot 4.1.2, PostgreSQL 18.7 and Maven Wrapper 3.9.9.
- Node.js 22.13+ and npm for the Expo SDK 58 / React Native 0.88.1 module.
- OpenSSL for private local credential generation.
- Host Java and Maven are not needed for the containerized build.

Open this directory in IntelliJ; import `backend/pom.xml` as a Maven project.
For native IDE execution, use the shared Spring Boot configuration described below.

Configure private local settings. The command creates `.env` if needed and
generates a database password only when one is absent; it never prints secrets:

```bash
./scripts/athens configure
```

The file is mode `0600` and ignored by Git. Never commit it or paste it into
logs. `DB_NAME` and `DB_USER` are set in `.env.example`; `API_PORT` defaults to
8080. Existing passwords are never replaced.

## Build and run

```bash
./scripts/athens init
```

`init`/`start` run PostgreSQL only. Start the backend from IntelliJ (local profile)
or via Maven when you need API endpoints.

The `scripts/athens` commands configure, initialize, start, stop, inspect status
and logs, keep PostgreSQL running for local migrations, and verify the backend:

```bash
./scripts/athens start
./scripts/athens migrate
./scripts/athens status
./scripts/athens logs
./scripts/athens stop
./scripts/athens verify
```

Stopping preserves database storage. No command removes volumes or application
data. `verify` runs the backend's PostgreSQL-backed integration suite; Docker is
required, and missing Docker fails the check rather than skipping it.

The image build invokes the Maven Wrapper in a Java 25 build image; no host Maven
is used. Image packaging skips tests because a Docker image build has no test
Docker daemon. Run the separate mandatory verification below before accepting changes.

Readiness is HTTP 200 with `{"status":"UP"}` only after startup and schema setup,
and HTTP 503 when database connectivity fails. Details/components are not exposed.
Connection acquisition and JDBC network timeouts are five seconds; readiness clients
use a ten-second timeout. PostgreSQL is published only on loopback for native backend access.
If you change `API_PORT`, use that port in host-side HTTP commands.

Liquibase applies one idempotent PostgreSQL baseline and records it in
`public.databasechangelog`. Add later schema changes as new changesets in
`db.changelog-master.yaml`; keep changesets unchanged once applied to shared databases.
Domain IDs are sequence-generated BIGINT values (JSON numbers). The existing SQL
scripts were edited in place for fresh schemas only, so databases created with the
earlier UUID IDs must be recreated. Session and invitation-token UUID strings are
unchanged. JPA validates the
mapped schema at startup without changing it, and open-session-in-view is
disabled. Session schema auto-initialization is disabled.
Roles, game modes and lobby statuses use sequence-generated BIGINT lookup tables
and foreign keys, mapped through JPA relationships.

## Authentication API

The API uses cookie-based sessions for browser, phone and CLI clients. There is no
public registration. Configure `SESSION_TIMEOUT` as a positive Spring duration
(default `30m`) and `AUTH_ALLOWED_ORIGINS` as a comma-separated list of exact
`http://` or `https://` origins (default `http://localhost:8080` and
`http://127.0.0.1:8080`). Wildcards and origins with paths are rejected. Cross-origin
clients must send credentials and the CSRF header returned by the API.

1. `GET /api/auth/csrf` returns `token`, `headerName` and `parameterName`.
2. `POST /api/auth/login` sends form-encoded `email` and `password`, plus the CSRF
   header; success is HTTP 200 and sets a renewed `SESSION` cookie.
3. Refresh the CSRF token, then call `GET /api/auth/me` for the authenticated
   account's `id` and `email`.
4. `POST /api/auth/logout` sends the current CSRF header and returns HTTP 204.

`GET /api/admin/accounts` returns safe account identifiers and roles to ADMIN
accounts only; USER receives 403 and anonymous callers receive 401.
Login failures and anonymous identity requests return HTTP 401 without redirects.
Cookies are HttpOnly and SameSite=Lax, and Secure when the request uses HTTPS.
CSRF protection applies to login and logout as well as other unsafe requests.

The `local` profile additionally allows the Expo web origins
`http://localhost:8081` and `http://127.0.0.1:8081`. If
`AUTH_ALLOWED_ORIGINS` is explicitly configured, include the frontend's exact
origin in that list. Backend configuration changes require a backend restart.

## Personal lobbies API

`GET /api/lobbies?mode=city` and `GET /api/lobbies?mode=museum` return the
authenticated account's current memberships in that mode, newest first. A missing,
blank or invalid mode returns HTTP 400; anonymous requests return HTTP 401. The
response is an array of safe summaries: `id`, `title`, `status`, `playerCount`,
`capacity` and `isGameMaster`. Status is `waiting` or `inRoute`. The endpoint does
not expose invitation codes, list public lobbies, or accept an account identity.

Fixture lobbies are disabled by default, including for the standard IntelliJ
`local` run. To opt in for a local development run, activate both `local` and
`lobby-fixtures` profiles:

```bash
cd backend
JAVA_HOME=$(/usr/libexec/java_home -F -v 25) \
  ./mvnw -B spring-boot:run -Dspring-boot.run.profiles=local,lobby-fixtures
```

Fixtures use the existing default accounts and are waiting-only sample data with
capacity two. Initialization is transactional and idempotent: existing fixture
lobbies are skipped without changing their titles, membership state or progress.
The shared Museum fixture is skipped if either default account already has a
current Museum membership. Fixture writes are disabled when `prod` or
`production` is active. Listing remains read-only.

## Prepared games and lobby lifecycle

All endpoints require authentication; mutations also require CSRF.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/games?mode=city\|museum` | Mode-filtered prepared catalog |
| `GET /api/games/{id}` | Safe metadata and supported settings |
| `POST /api/lobbies` | Create a waiting lobby as participating GM |
| `GET /api/lobbies/{id}` | Member-only details and shared start state |
| `GET /api/lobbies/{id}/invitation` | Member-only private invitation token |
| `POST /api/lobbies/join` | Join by `invitationToken` |
| `PUT /api/lobbies/{id}/readiness` | Set the caller's City `ready` state |
| `POST /api/lobbies/{id}/start` | Explicit GM start |

Creation accepts `gameId`, `version` and optional `followUpsEnabled`. Capacity is
two. City uses one cooperative Team and manual readiness; Museum uses two
one-Player Teams and automatic readiness. Joining never auto-starts. Start freezes
private content/rules once, with a 30-minute deadline unchanged by retries.
Museum support ends at this shared start contract; gameplay is not implemented.
Public responses exclude answers, target coordinates and internal AI markers.

Prepared content uses plain text fields; catalog `title` and `description` are
strings, not language-keyed objects. Bilingual storage and translation tables are
not implemented. The pre-production schema is defined directly in
`prepared-games.sql`; there is no bilingual conversion migration. Existing
development databases created with the previous script need recreating before
startup because the Liquibase checksum and schema have changed.

Complete fictional English prepared content is opt-in:

```bash
cd backend
JAVA_HOME=$(/usr/libexec/java_home -F -v 25) \
  ./mvnw -B spring-boot:run -Dspring-boot.run.profiles=local,prepared-game-fixtures
```

Demo content is excluded from production, and repeated initialization preserves
existing content. The earlier listing-only lobby fixtures are not silently
attached to prepared games; use the catalog and creation endpoint for a complete
lobby flow.

## Run the backend from IntelliJ

Start PostgreSQL with the current database-only Compose configuration:

```bash
./scripts/athens start
```

Select **Athens Backend (local)** in IntelliJ's Run/Debug configurations and Run
or Debug it. The shared configuration uses module `platform`, working directory
`backend`, profile `local` and the installed Java 25 SDK. It does not change your
global Java default or existing IDE configurations.

Liquibase initializes the default development accounts from the baseline.
Existing passwords and roles are preserved; no separate demo profile is required.

The `local` profile defaults to binding the backend to `127.0.0.1`, connects to
PostgreSQL on loopback, and loads the root `.env` using Spring's native
Java-properties import. The shared IntelliJ run configuration sets
`SERVER_ADDRESS=0.0.0.0` for phone development on trusted Wi-Fi. Remove that
environment override in IntelliJ to return to loopback-only access.
Keep that file in plain, unquoted `KEY=value` format, without shell interpolation
or backslash escapes. Missing required settings still fail validation; credentials
are never stored in the shared run configuration.

PostgreSQL is exposed only to loopback on port 5432. Set `DB_PORT` in `.env` if a
different local port is needed; the local profile and Compose override use it.
The standard Compose file already publishes this loopback-only port.

The Java 25 SDK used by this configuration is:

```text
~/Library/Java/JavaVirtualMachines/jdk-25.0.5+8/Contents/Home
```

You can also select that SDK in IntelliJ's Project Structure for IDE compilation.
On another machine, install/select Java 25 and adjust the configuration's JRE path.
For the same native run from a terminal:

```bash
cd backend
JAVA_HOME=$(/usr/libexec/java_home -F -v 25) ./mvnw -B spring-boot:run -Dspring-boot.run.profiles=local
```

Check `http://127.0.0.1:8080/actuator/health/readiness` (or the port set by
`API_PORT`). The current Compose configuration does not run a backend container;
keep the native backend running when using the API. Stopping PostgreSQL preserves
its database volume.

## Automated verification

Tests require Docker and real PostgreSQL 18.7; missing Docker fails rather than skips.
Each run creates disposable isolated test databases, not your Compose database.

With Java 25 installed, the standard command is:

```bash
cd backend
./mvnw -B verify
```

Alternatively, from the project root on Docker Desktop, run the same Wrapper in
Java 25, giving Testcontainers access to Docker and its published database ports:

```bash
DOCKER_SOCKET=$(docker context inspect --format '{{.Endpoints.docker.Host}}')
DOCKER_SOCKET=${DOCKER_SOCKET#unix://}
test -S "$DOCKER_SOCKET" || { echo "A local Unix Docker socket is required" >&2; exit 1; }
docker run --rm \
  --add-host=host.docker.internal:host-gateway \
  -e TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal \
  -e TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock \
  -v "$DOCKER_SOCKET:/var/run/docker.sock" \
  -v "$PWD/backend:/workspace" \
  -v athens-platform-maven-cache:/root/.m2 \
  -w /workspace eclipse-temurin:25-jdk ./mvnw -B verify
```

This requires a local Unix socket, not a remote Docker context. No default Java
installation or Docker context is changed. The Maven cache volume contains build
dependencies only. Tests cover fresh initialization, baseline replay against existing data,
schema validation, readiness during database outage/recovery, missing/blank
configuration and failed-changeset data preservation.
They also verify hashed/idempotent accounts, login failures, CSRF/origin rejection,
HTTPS cookies, session renewal/expiry/logout/restart, and administrator GET/HEAD access.

## Operations and persistent storage

```bash
docker compose ps
docker compose logs --tail=100 database
docker compose restart
docker compose stop
docker compose up --wait --wait-timeout 120
```

Stop preserves data. PostgreSQL 18 storage is mounted at `/var/lib/postgresql`.
For a stronger persistence check, recreate containers without deleting the volume:

```bash
docker compose down
docker compose up --wait --wait-timeout 120
docker compose exec -T database sh -c \
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT id, exectype FROM public.databasechangelog ORDER BY orderexecuted;"'
```

Verify any existing application data as well as migration history after recreation.
Never use `down --volumes` for normal shutdown. Changing `.env` credentials does
not change credentials already initialized in a persistent PostgreSQL volume;
an authentication failure is not a reason to reset the database.

To verify outage behavior, stop only this stack's database, check for HTTP 503,
then restore it and confirm HTTP 200:

```bash
docker compose stop database
curl --max-time 10 -sS -o /dev/null -w '%{http_code}\n' \
  http://127.0.0.1:8080/actuator/health/readiness
docker compose up -d --wait --wait-timeout 120 database
curl --fail --retry 10 --retry-delay 2 --retry-all-errors --max-time 10 \
  http://127.0.0.1:8080/actuator/health/readiness
```

Missing configuration, failed migrations and unsuccessful startup must not be
treated as success. Inspect the named failing service and its logs; do not reset
storage. Default logs and health responses must never disclose database passwords.
Use `docker compose config --quiet`, not resolved configuration output, when
sharing diagnostics.

## Mobile technical shell

The mobile app is infrastructure only: no product screens or gameplay. It uses
the shared API and server-managed sessions; it never connects to PostgreSQL.
Configure its public API URL for the target device, then start Expo and type-check:

```bash
cd mobileapp
npm ci
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8080 npm run start
npm run typecheck
npx expo export --platform ios
```

Use `http://10.0.2.2:8080` for the Android emulator, the simulator's reachable
loopback URL for iOS, or the development machine's LAN address for a physical
device only after deliberately enabling appropriate access. For phone development,
restart the IntelliJ backend configuration with its `SERVER_ADDRESS` override and
keep the phone and Mac on the same trusted Wi-Fi. Update the API URL in
`mobileapp/.env.development`, the EAS development profile, and the IntelliJ
`AUTH_ALLOWED_ORIGINS` override when the Mac's LAN address changes. Backend
launches without the address override remain loopback-only.
For Expo web with the LAN API URL, open the preview using the same Mac LAN
hostname/IP so session cookies remain same-site; the IntelliJ configuration
allows that exact frontend origin through `AUTH_ALLOWED_ORIGINS`.
`EXPO_PUBLIC_API_BASE_URL` is bundled into the app and must not contain
credentials. Import API clients directly from their domain modules:

- `AuthApi`: login, current account, and logout (`src/api/auth.ts`).
- `LobbiesApi.list(mode)`: personal City/Museum lobbies (`src/api/lobbies.ts`).
- `AdminApi.listAccounts()`: the ADMIN-only account listing (`src/api/admin.ts`).

Pass a shared `HttpClient` from `src/api/client.ts` to the clients needed by the
application. There is no central API facade or endpoint registry to maintain.
`ApiError.status` exposes unsuccessful HTTP responses; network and
response-parsing errors propagate to the caller.

Data types live separately in `mobileapp/src/models/` (account, lobby, and game
models), not inside API modules. Shared screen state lives in small
domain-specific Zustand stores under `mobileapp/src/stores/`. The game-setup
store shares the selected game between catalog and settings and retains it when
reopening the catalog; card expansion and text inputs remain local.

The store is in-memory, not a persisted API cache or offline gameplay engine.
City gameplay remains online-only. App-restart persistence, queued offline
actions, and synchronization are not implemented by choosing Zustand alone.

Add implemented backend endpoints to the corresponding domain module, using
`src/api/client.ts` for requests instead of duplicating fetch, cookies, or CSRF
handling. The transport obtains a fresh CSRF token before each state-changing
request and accepts standard `RequestInit` options; callers of endpoints returning
no content do not parse JSON. Do not add placeholder endpoints or wire preview
screens until their backend contracts and integration are approved.

### Update the local preview on save

Keep `npm run start` running in `mobileapp` and open the app in Expo Go or a
development build. React Native Fast Refresh is enabled by default: saving a
component, stylesheet, or imported module updates the connected preview without
exporting or redeploying the app.

If changes do not appear, press `m` in the Expo terminal to open the device's
developer menu and select **Enable Fast Refresh** if it is disabled. Press `r`
for a manual reload. App configuration or native dependency changes can require
restarting Expo or rebuilding the development client; static exports do not
update on save.
