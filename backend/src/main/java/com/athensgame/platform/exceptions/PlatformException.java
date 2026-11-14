package com.athensgame.platform.exceptions;

public class PlatformException extends RuntimeException {

    private final ErrorCode code;

    public PlatformException(ErrorCode code) {
        super(code.message());
        this.code = code;
    }

    public ErrorCode code() {
        return code;
    }
}
