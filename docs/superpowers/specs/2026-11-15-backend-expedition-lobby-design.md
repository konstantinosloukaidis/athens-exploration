# Backend-connected expedition lobby design

## Goal and scope

Connect the authenticated lobby flow to existing lobby lifecycle and prepared
game APIs. Opening a lobby loads its current backend details and selected game
into a real lobby room. The existing City preview remains local-only and
unchanged. This work is mobile-client-only; backend contract adjustments are
owned separately.

## Entry and data flow

Tapping a lobby card opens `/lobbies/lobby` with its lobby ID. The route fetches
`GET /api/lobbies/{id}` and, when the lobby has a selected game, fetches
`GET /api/games/{gameId}`. It verifies the returned game version matches the
version selected by the lobby, then stores both values in `lobbyStore`. A lobby
without a selected game remains viewable with an explicit unavailable-game
state; it does not attempt game loading.

The invitation join flow continues to refresh and return to the lobby list.
The user opens the joined lobby from that list. Lobby creation also continues
to return to the list.

## Lobby room behavior

Create a separate backend-connected lobby room rather than reusing the
preview's simulated screen. Display the selected game, lobby status, player
count, capacity, participants, readiness, and available start/session
information. All visible text uses existing English/Greek i18n resources.

For configured lobbies, readiness calls
`PUT /api/lobbies/{id}/readiness` with `{ "ready": boolean }`. Explicit start
calls `POST /api/lobbies/{id}/start`. Each successful mutation replaces the
stored lobby details with the response; the selected game remains in the
store. After start, remain on the lobby room and display the started state and
`playSessionId` when present. Do not navigate into preview screens or imply
that gameplay is connected.

## State, errors, and navigation

`lobbyStore` holds the active `LobbyDetails` and its matching `PreparedGame`,
with minimal setters/update/clear actions. The route owns loading and request
retry state. A fresh route entry fetches current details rather than trusting
stale stored lobby data. Failed requests show an explicit localized error and
retry action; failed mutations do not alter the stored details. Version
mismatch is surfaced as an explicit localized error rather than showing
settings for a different game version.

Wire the lobby-card callback to pass its ID, correct the current callback
contract mismatch, and register the real lobby route under the authenticated
stack. Keep preview state, routes, and entry behavior separate.

## Verification

Add focused mobile tests for the lobby details/readiness/start API methods,
card-to-room navigation, loading the lobby and matching game into the store,
mutation response updates, start-state rendering, version mismatch, and
request errors/retry. Run the mobile typecheck and relevant tests.

## Out of scope

Backend changes, invitation auto-navigation, lobby discovery changes,
gameplay/session APIs, and modifications to the existing preview journey.
