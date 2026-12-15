package com.athensgame.platform.exceptions;

import org.springframework.http.HttpStatus;

public enum ErrorCode {
    MUSEUM_FOLLOW_UPS_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Museum follow-ups are not supported"),
    ACCOUNT_UNAVAILABLE(HttpStatus.NOT_FOUND, "Account is unavailable"),
    LOBBY_UNAVAILABLE(HttpStatus.NOT_FOUND, "Lobby is unavailable"),
    INVITATION_UNAVAILABLE(HttpStatus.NOT_FOUND, "Invitation is unavailable"),
    GAME_UNAVAILABLE(HttpStatus.NOT_FOUND, "Game unavailable"),
    PREPARED_GAME_UNAVAILABLE(HttpStatus.NOT_FOUND, "Prepared game is unavailable"),
    MUSEUM_MEMBERSHIP_EXISTS(HttpStatus.CONFLICT, "Player already has an active Museum membership"),
    MEMBERSHIP_INACTIVE(HttpStatus.CONFLICT, "Inactive membership cannot be reactivated"),
    LOBBY_NOT_WAITING(HttpStatus.CONFLICT, "Lobby is no longer waiting"),
    LOBBY_FULL(HttpStatus.CONFLICT, "Lobby is full"),
    READINESS_AUTOMATIC(HttpStatus.CONFLICT, "Museum readiness is automatic"),
    READINESS_LOCKED(HttpStatus.CONFLICT, "Readiness cannot change after start"),
    NOT_GAME_MASTER(HttpStatus.CONFLICT, "Only the participating Game Master can start"),
    LOBBY_NOT_STARTABLE(HttpStatus.CONFLICT, "Lobby cannot be started"),
    PLAYERS_MISSING(HttpStatus.CONFLICT, "Both Players must join before start"),
    PLAYERS_NOT_READY(HttpStatus.CONFLICT, "Both Players must be ready before start"),
    NO_GAME_SELECTED(HttpStatus.CONFLICT, "Lobby has no selected prepared game"),
    PLAY_SESSION_UNAVAILABLE(HttpStatus.NOT_FOUND, "City play session is unavailable"),
    PLAY_SESSION_CLOSED(HttpStatus.CONFLICT, "This play session has ended"),
    THREAD_UNAVAILABLE(HttpStatus.CONFLICT, "Choose an unfinished thread"),
    LOCATION_UNAVAILABLE(HttpStatus.CONFLICT, "This is not the current location"),
    LOCATION_READING_STALE(HttpStatus.CONFLICT, "Location reading is too old; please recalibrate GPS"),
    LOCATION_ACCURACY_INSUFFICIENT(HttpStatus.CONFLICT, "Location accuracy is insufficient; please recalibrate GPS"),
    ARRIVAL_NOT_VERIFIED(HttpStatus.CONFLICT, "You have not reached this location yet"),
    FOLLOW_UP_UNAVAILABLE(HttpStatus.CONFLICT, "This follow-up or answer is unavailable"),
    FOLLOW_UP_ANSWERED(HttpStatus.CONFLICT, "This follow-up has already been answered"),
    LOCATIONS_INCOMPLETE(HttpStatus.CONFLICT, "Complete all locations before finishing");

    private final HttpStatus status;
    private final String message;

    ErrorCode(HttpStatus status, String message) {
        this.status = status;
        this.message = message;
    }

    public HttpStatus status() {
        return status;
    }

    public String message() {
        return message;
    }
}
