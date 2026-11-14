# Athens History Game platform

The platform provides a PostgreSQL-backed Spring Boot API, email/password
authentication, persistent server sessions and an Expo mobile technical shell.
Gameplay, designed screens and real-user onboarding remain out of scope.

## Backend structure

The [backend package](backend/src/main/java/com/athensgame/platform/) uses these layers:

- `repositories/` -- SQL and persistence.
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
curl --fail --max-time 10 http://127.0.0.1:8080/actuator/health/readiness
```

The `scripts/athens` commands configure, initialize, start, stop, inspect status
and logs, apply migrations, seed optional demo accounts, and verify the backend:

```bash
./scripts/athens start
./scripts/athens migrate
./scripts/athens status
./scripts/athens logs backend
./scripts/athens stop
./scripts/athens verify
```

Stopping preserves database storage. No command removes volumes or application
data. `verify` runs the backend's PostgreSQL-backed integration suite; Docker is
required, and missing Docker fails the check rather than skipping it.

The image build invokes the Maven Wrapper in a Java 25 build image; no host Maven
is used. Image packaging skips tests because a Docker image build has no test
Docker daemon. Run the separate mandatory verification below before accepting changes.

Readiness is HTTP 200 with `{"status":"UP"}` only after startup and migrations,
and HTTP 503 when database connectivity fails. Details/components are not exposed.
Connection acquisition and JDBC network timeouts are five seconds; readiness clients
use a ten-second timeout. PostgreSQL is private to the Compose network.
If you change `API_PORT`, use that port in host-side HTTP commands.

Flyway creates the `athens` schema and records migrations in
`public.flyway_schema_history`. Accounts and Spring Session JDBC tables are
migrated under `athens`; session schema auto-initialization is disabled. The history
schema is fixed independently of the database role's search path.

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

Migration V5 expires existing login sessions once because the serialized principal
moved packages. Accounts, passwords and roles are preserved; clients sign in again.
Subsequent backend restarts still preserve unexpired sessions.

### Optional demo accounts

The normal Compose and IntelliJ configurations do not create accounts. To opt in,
run the following command. It generates private user/admin passwords only when
they are absent from `.env`, then starts the explicit demo profile:

```bash
./scripts/athens seed
```

It initializes `user@athens.test` and `admin@athens.test` with BCrypt hashes.
Reruns do not duplicate accounts or reset passwords/roles. View credentials only
in a private editor; the command and application diagnostics never print them.
The profile is intended only for local, non-production use.

## Run the backend from IntelliJ

Stop the Docker backend to free the API port, then start only PostgreSQL with
the opt-in local port mapping. Both modes use the same persistent database volume:

```bash
docker compose stop backend
docker compose -f compose.yaml -f compose.local.yaml up -d --wait --wait-timeout 120 database
```

Select **Athens Backend (local)** in IntelliJ's Run/Debug configurations and Run
or Debug it. The shared configuration uses module `platform`, working directory
`backend`, profile `local` and the installed Java 25 SDK. It does not change your
global Java default or existing IDE configurations.

The `local` profile does not seed accounts. Existing demo accounts work in either
mode after `scripts/athens seed`; to initialize them during a native run, explicitly
select `local,demo` and supply both private demo passwords in the root `.env`.

The `local` profile binds the backend to `127.0.0.1`, connects to PostgreSQL on
loopback, and loads the root `.env` using Spring's native Java-properties import.
Keep that file in plain, unquoted `KEY=value` format, without shell interpolation
or backslash escapes. Missing required settings still fail validation; credentials
are never stored in the shared run configuration.

PostgreSQL is exposed only to loopback on port 5432. Set `DB_PORT` in `.env` if a
different local port is needed; the local profile and Compose override use it.
The original Compose file still does not publish PostgreSQL.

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
`API_PORT`). To return to all-Docker mode, first stop the IDE/terminal backend,
then run `docker compose up --build --wait --wait-timeout 120` from the root
without the local override. No volume deletion is needed.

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
dependencies only. Tests cover initialization, migration reruns, readiness during
database outage/recovery, missing/blank configuration and invalid migration rollback.
They also verify hashed/idempotent accounts, login failures, CSRF/origin rejection,
HTTPS cookies, session renewal/expiry/logout/restart, and administrator GET/HEAD access.

## Operations and persistent storage

```bash
docker compose ps
docker compose logs --tail=100 backend database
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
  'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT version, success FROM public.flyway_schema_history;"'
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
device only after deliberately enabling appropriate access. The default backend
is loopback-only, so changing the URL alone does not expose it to a physical device.
`EXPO_PUBLIC_API_BASE_URL` is bundled into the app and must not contain
credentials. `mobileapp/src/api.ts` provides typed login, current-account and
logout calls using the backend's CSRF/session-cookie contract.
