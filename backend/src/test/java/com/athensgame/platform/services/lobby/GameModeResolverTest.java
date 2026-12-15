package com.athensgame.platform.services.lobby;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.lang.reflect.Field;
import java.util.Optional;

import com.athensgame.platform.entities.Mode;
import com.athensgame.platform.models.enums.GameMode;
import com.athensgame.platform.repositories.ModeRepository;
import org.junit.jupiter.api.Test;

class GameModeResolverTest {

    @Test
    void resolvesEveryEnumModeFromRepositoryAndMapsBackToEnum() throws Exception {
        ModeRepository repository = mock(ModeRepository.class);
        for (GameMode gameMode : GameMode.values()) {
            Mode entity = modeEntity(gameMode.name());
            when(repository.findByName(gameMode.name())).thenReturn(Optional.of(entity));

            Mode resolved = new GameModeResolver(repository).of(gameMode);
            assertThat(resolved).isSameAs(entity);
            assertThat(resolved.gameMode()).isEqualTo(gameMode);
        }
    }

    @Test
    void throwsClearExceptionWhenDatabaseModeIsMissing() {
        ModeRepository repository = mock(ModeRepository.class);
        when(repository.findByName(GameMode.CITY.name())).thenReturn(Optional.empty());

        var resolver = new GameModeResolver(repository);
        assertThatThrownBy(() -> resolver.of(GameMode.CITY))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining(GameMode.CITY.name());
    }

    private static Mode modeEntity(String name) throws Exception {
        var constructor = Mode.class.getDeclaredConstructor();
        constructor.setAccessible(true);
        Mode mode = constructor.newInstance();
        Field field = Mode.class.getDeclaredField("name");
        field.setAccessible(true);
        field.set(mode, name);
        return mode;
    }
}
