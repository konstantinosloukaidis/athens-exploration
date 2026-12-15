package com.athensgame.platform.models;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import com.athensgame.platform.models.enums.GameMode;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class DomainIdSerializationTest {

    private final JsonMapper mapper = JsonMapper.builder().findAndAddModules().build();

    private JsonNode json(Object value) {
        return mapper.valueToTree(value);
    }

    @Test
    void accountAndSummaryIdsAreNumbers() {
        JsonNode identity = json(new AccountIdentity(1L, "a@b.test", null));
        assertThat(identity.get("id").isIntegralNumber()).isTrue();
        assertThat(identity.get("username").isNull()).isTrue();
        JsonNode summary = json(new AccountSummary(1L, "a@b.test", "USER", "athena"));
        assertThat(summary.get("id").isIntegralNumber()).isTrue();
        assertThat(summary.get("username").asText()).isEqualTo("athena");
        assertThat(json(new AccountSummary(2L, "c@d.test", null, null)).get("username").isNull()).isTrue();
        assertThat(json(new LobbySummary(3L, "t", "WAITING", 1, 4, true)).get("id").isIntegralNumber()).isTrue();
        JsonNode game = json(new PreparedGameSummary(
                4L, 1, ApiNames.of(GameMode.CITY), "t", "d", false, true,
                new PreparedCitySettings(60, 4, 1, List.of(1), 1, true, 2, 2)));
        assertThat(game.get("id").isIntegralNumber()).isTrue();
        assertThat(game.get("premium").isBoolean()).isTrue();
        assertThat(game.get("premium").asBoolean()).isTrue();
    }

    @Test
    void lobbyDetailsNestedIdsAreNumbers() {
        var details = new LobbyLifecycleViews.LobbyDetails(
                5L,
                new LobbyLifecycleViews.SelectedGame(6L, 1, ApiNames.of(GameMode.CITY), "t"),
                "WAITING", 4, 1, true, false,
                List.of(new LobbyLifecycleViews.Participant(7L, true, false, 1)),
                8L, null, null);
        JsonNode node = json(details);
        assertThat(node.get("id").isIntegralNumber()).isTrue();
        assertThat(node.get("game").get("id").isIntegralNumber()).isTrue();
        assertThat(node.get("participants").get(0).get("accountId").isIntegralNumber()).isTrue();
        assertThat(node.get("playSessionId").isIntegralNumber()).isTrue();
    }

    @Test
    void invitationTokenStaysText() {
        JsonNode node = json(new LobbyLifecycleViews.InvitationDetails(9L, "a1b2c3d4"));
        assertThat(node.get("lobbyId").isIntegralNumber()).isTrue();
        assertThat(node.get("invitationToken").isTextual()).isTrue();
    }

    @Test
    void invitationTokenInputCannotExceedDatabaseLength() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            assertThat(validator.validate(new LobbyLifecycleRequests.JoinLobby("12345678"))).isEmpty();
            assertThat(validator.validate(new LobbyLifecycleRequests.JoinLobby("123456789"))).isNotEmpty();
        }
    }
}
