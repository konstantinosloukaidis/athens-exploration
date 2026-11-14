package com.athensgame.platform.configurations;

import java.util.Locale;

import com.athensgame.platform.models.enums.GameMode;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

// Accepts the lowercase API form ("city", "museum"); a failed conversion surfaces as HTTP 400.
@Component
class GameModeConverter implements Converter<String, GameMode> {

    @Override
    public GameMode convert(String source) {
        return GameMode.valueOf(source.toUpperCase(Locale.ROOT));
    }
}
