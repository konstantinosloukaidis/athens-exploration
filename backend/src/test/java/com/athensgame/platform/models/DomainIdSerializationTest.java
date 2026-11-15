package com.athensgame.platform.models;

import static org.assertj.core.api.Assertions.assertThat;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import java.util.List;
import org.junit.jupiter.api.Test;

class DomainIdSerializationTest {

    private final JsonMapper mapper = JsonMapper.builder().findAndAddModules().build();

    private JsonNode json(Object value) {
        return mapper.valueToTree(value);
    }

    @Test
    void accountAndSummaryIdsAreNumbers() {
        assertThat(json(new AccountIdentity(1L, "a@b.test")).get("id").isIntegralNumber()).isTrue();
        assertThat(json(new AccountSummary(1L, "a@b.test", "USER")).get("id").isIntegralNumber()).isTrue();
        assertThat(json(new LobbySummary(3L, "t", "WAITING", 1, 4, true)).get("id").isIntegralNumber()).isTrue();
        JsonNode game = json(new PreparedGameSummary(
                4L, 1, "CITY", "t", "d", false,
                new PreparedCitySettings(60, 4, 1, List.of(1), 1, true, 2, 2)));
        assertThat(game.get("id").isIntegralNumber()).isTrue();
    }

    @Test
    void lobbyDetailsNestedIdsAreNumbers() {
        var details = new LobbyLifecycleViews.LobbyDetails(
                5L,
                new LobbyLifecycleViews.SelectedGame(6L, 1, "CITY", "t"),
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
        JsonNode node = json(new LobbyLifecycleViews.InvitationDetails(9L, "abc-token"));
        assertThat(node.get("lobbyId").isIntegralNumber()).isTrue();
        assertThat(node.get("invitationToken").isTextual()).isTrue();
    }
}
