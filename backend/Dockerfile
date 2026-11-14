FROM eclipse-temurin:25-jdk AS build
WORKDIR /workspace
COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src src
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:25-jre
RUN apt-get update && apt-get install -y --no-install-recommends curl && apt-get clean
WORKDIR /app
COPY --from=build --chown=10001:10001 /workspace/target/platform.jar platform.jar
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=8s --start-period=20s --retries=12 \
    CMD curl --fail --silent --max-time 7 http://127.0.0.1:8080/actuator/health/readiness > /dev/null || exit 1
ENTRYPOINT ["java", "-jar", "platform.jar"]
