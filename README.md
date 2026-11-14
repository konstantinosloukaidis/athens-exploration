# Athens History Game platform

Story 1.1: a shared Spring Boot API foundation, PostgreSQL and migrations.
Authentication, gameplay, clients and the full management command are later stories.

## Requirements and configuration

- Docker Desktop or a compatible local Docker Engine with Compose.
- Java 25 LTS, Spring Boot 4.1.2, PostgreSQL 18.7 and Maven Wrapper 3.9.9.
- Host Java and Maven are not needed for the containerized build.

Open this directory in IntelliJ; import `backend/pom.xml` as a Maven project.
For native IDE execution, use the shared Spring Boot configuration described below.

From this directory, create private local configuration without printing a password:

```bash
umask 077
cp -n .env.example .env
```

Set the required nonblank `DB_PASSWORD` in `.env` using your editor.
The file is ignored by Git; never commit it or paste it into logs.
`DB_NAME` and `DB_USER` are also required. `API_PORT` defaults to 8080.

## Build and run

```bash
docker compose config --quiet
docker compose up --build --wait --wait-timeout 120
curl --fail --max-time 10 http://127.0.0.1:8080/actuator/health/readiness
```

The image build invokes the Maven Wrapper in a Java 25 build image; no host Maven
is used. Image packaging skips tests because a Docker image build has no test
Docker daemon. Run the separate mandatory verification below before accepting changes.

Readiness is HTTP 200 with `{"status":"UP"}` only after startup and migrations,
and HTTP 503 when database connectivity fails. Details/components are not exposed.
Connection acquisition and JDBC network timeouts are five seconds; readiness clients
use a ten-second timeout. PostgreSQL is private to the Compose network.
If you change `API_PORT`, use that port in host-side HTTP commands.

Flyway creates the `athens` schema and records migrations in
`public.flyway_schema_history`. No gameplay or dummy account tables are created.
The history schema is fixed independently of the database role's search path.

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
