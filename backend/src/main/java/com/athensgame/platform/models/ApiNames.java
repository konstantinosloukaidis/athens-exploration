package com.athensgame.platform.models;

import java.util.Locale;

public final class ApiNames {

    private ApiNames() {
    }

    public static String of(Enum<?> value) {
        return value.name().toLowerCase(Locale.ROOT);
    }
}
