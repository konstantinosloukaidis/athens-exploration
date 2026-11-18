# Backend-Connected Expedition Lobby Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open a real lobby room from the lobby list, load its backend lobby and prepared-game data into a shared store, and wire readiness and start actions to the backend.

**Architecture:** Add typed lifecycle methods to `LobbiesApi`; keep the active `LobbyDetails` and matching `PreparedGame` in a small Zustand store. A dedicated authenticated lobby route fetches fresh details and renders a separate, localized room screen; mutation responses update the store, and a successful start remains on that screen.

**Tech Stack:** Expo Router, React Native, TypeScript, Zustand, `react-i18next`, Node's built-in test runner.

## Global Constraints

- Keep the City preview local-only and unchanged.
- Do not add backend changes or gameplay/session API calls.
- Joining by invitation continues to refresh and return to the lobby list; the user opens the joined lobby from that list.
- Keep user-visible text in both English and Greek i18n resources.
- Failed requests must be visible and retryable; failed mutations must not replace stored lobby details.
- A selected-game version mismatch must be surfaced rather than displaying settings for a different version.

---

### Task 1: Add typed lobby lifecycle API methods

**Files:**
- Modify: `mobileapp/src/models/lobby.ts`
- Modify: `mobileapp/src/api/lobbies.ts`
- Test: `mobileapp/tests/api/client.test.cjs`

**Interfaces:**
- Produces `LobbiesApi.details(lobbyId: number): Promise<LobbyDetails>`.
- Produces `LobbiesApi.setReadiness(lobbyId: number, ready: boolean): Promise<LobbyDetails>`.
- Produces `LobbiesApi.start(lobbyId: number): Promise<LobbyDetails>`.
- `LobbyDetails.game` has type `{ id: number; version: number; mode: LobbyMode; title: string } | null` because existing fixture lobbies may have no selected game.

- [ ] **Step 1: Write a failing contract test**

Add a test to `client.test.cjs` using its existing `setup`, `csrf`, and `baseUrl` helpers:

```js
test('lobby details and lifecycle mutations use the backend contracts', async (t) => {
  const lobby = {
    id: 8,
    game: { id: 7, version: 3, mode: 'city', title: 'Prepared game' },
    status: 'waiting',
    capacity: 2,
    playerCount: 1,
    followUpsEnabled: true,
    everyoneReady: false,
    participants: [],
    playSessionId: null,
    startedAt: null,
    deadline: null,
  };
  const started = { ...lobby, status: 'inRoute', playSessionId: 19 };
  const { lobbies, calls } = setup(t, [
    Response.json(lobby),
    csrf('ready-csrf'), Response.json(lobby),
    csrf('start-csrf'), Response.json(started),
  ]);

  assert.deepEqual(await lobbies.details(8), lobby);
  assert.deepEqual(await lobbies.setReadiness(8, true), lobby);
  assert.deepEqual(await lobbies.start(8), started);
  assert.deepEqual(calls.map(({ url }) => url), [
    `${baseUrl}/api/lobbies/8`,
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies/8/readiness`,
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies/8/start`,
  ]);
  assert.equal(calls[2].options.method, 'PUT');
  assert.deepEqual(JSON.parse(calls[2].options.body), { ready: true });
  assert.equal(calls[2].options.headers.get('X-CSRF-TOKEN'), 'ready-csrf');
  assert.equal(calls[4].options.method, 'POST');
  assert.equal(calls[4].options.headers.get('X-CSRF-TOKEN'), 'start-csrf');
  assert.equal(calls[4].options.headers.get('Content-Type'), 'application/json');
  assert.deepEqual(JSON.parse(calls[4].options.body), {});
});
```

- [ ] **Step 2: Run the focused API test and confirm it fails**

Run from `mobileapp/`: `node --test tests/api/client.test.cjs`

Expected: the new test fails because the lifecycle methods do not exist.

- [ ] **Step 3: Implement the DTO and methods**

Change the nested `game` type in `LobbyDetails` to `{ id: number; version: number; mode: LobbyMode; title: string } | null`. Implement `details` through `HttpClient.get`; implement mutations with `HttpClient.request`, JSON content type, and the request body shown below. Leave CSRF handling to `HttpClient`.

```ts
details(lobbyId: number): Promise<LobbyDetails> {
  return this.client.get<LobbyDetails>(`/api/lobbies/${lobbyId}`);
}

setReadiness(lobbyId: number, ready: boolean): Promise<LobbyDetails> {
  return this.client.request(`/api/lobbies/${lobbyId}/readiness`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ready }),
  }).then((response) => response.json());
}

start(lobbyId: number): Promise<LobbyDetails> {
  return this.client.request(`/api/lobbies/${lobbyId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  }).then((response) => response.json());
}
```

- [ ] **Step 4: Add failure assertions and rerun the API test**

Extend the existing lobby write-failure test with a 409 response for `setReadiness` and a 409 response for `start`; assert both reject with `ApiError.status === 409`. Run `node --test tests/api/client.test.cjs` from `mobileapp/`.

Expected: all API client tests pass, including the new contract and rejection assertions.

- [ ] **Step 5: Commit the API contract**

```bash
git add mobileapp/src/models/lobby.ts mobileapp/src/api/lobbies.ts mobileapp/tests/api/client.test.cjs
git commit -m "feat: add lobby lifecycle client methods" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 2: Create the active lobby store

**Files:**
- Create: `mobileapp/src/stores/lobbyStore.ts`
- Test: `mobileapp/tests/lobbies/lobbyStore.test.cjs`

**Interfaces:**
- Consumes: `LobbyDetails` from Task 1 and `PreparedGame` from `mobileapp/src/models/game.ts`.
- Produces `useLobbyStore`, with `details: LobbyDetails | null`, `game: PreparedGame | null`, `setActiveLobby(details: LobbyDetails, game: PreparedGame | null): void`, `updateDetails(details: LobbyDetails): void`, and `clear(): void`.
- `updateDetails` changes the backend lobby response while preserving the already loaded game.

- [ ] **Step 1: Write failing store tests**

Create `lobbyStore.test.cjs` with the existing `loadModule` pattern. Use this test with a City lobby ID `8` and prepared game ID `7`, version `3`:

```js
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const { useLobbyStore: store } = loadModule(path.join(root, 'src/stores/lobbyStore.ts'));
const details = {
  id: 8, game: { id: 7, version: 3, mode: 'city', title: 'Prepared game' },
  status: 'waiting', capacity: 2, playerCount: 1, followUpsEnabled: false,
  everyoneReady: false, participants: [], playSessionId: null, startedAt: null, deadline: null,
};
const game = {
  id: 7, version: 3, mode: 'city', title: 'Prepared game', description: 'City game',
  demo: true, premium: false,
  settings: {
    durationMinutes: 30, playerCapacity: 2, threadCount: 1, locationsPerThread: [1],
    maxActiveThreads: 1, optionalFollowUpsUnscored: false, teamCount: 1, playersPerTeam: 2,
  },
};

test('active lobby details update without dropping the prepared game', () => {
  store.getState().clear();
  store.getState().setActiveLobby(details, game);
  assert.deepEqual(store.getState().details, details);
  assert.deepEqual(store.getState().game, game);

  store.getState().updateDetails({ ...details, everyoneReady: true });
  assert.equal(store.getState().details.everyoneReady, true);
  assert.deepEqual(store.getState().game, game);

  store.getState().clear();
  assert.equal(store.getState().details, null);
  assert.equal(store.getState().game, null);
});
```

Run from `mobileapp/`: `node --test tests/lobbies/lobbyStore.test.cjs`

Expected: it fails because `lobbyStore.ts` has no store implementation.

- [ ] **Step 2: Implement the minimal store**

Use Zustand `create`, initialize both values to `null`, and implement only the three actions in the interface:

```ts
import { create } from 'zustand';
import type { LobbyDetails } from '../models/lobby';
import type { PreparedGame } from '../models/game';

type LobbyState = {
  details: LobbyDetails | null;
  game: PreparedGame | null;
  setActiveLobby(details: LobbyDetails, game: PreparedGame | null): void;
  updateDetails(details: LobbyDetails): void;
  clear(): void;
};

export const useLobbyStore = create<LobbyState>((set) => ({
  details: null,
  game: null,
  setActiveLobby: (details, game) => set({ details, game }),
  updateDetails: (details) => set({ details }),
  clear: () => set({ details: null, game: null }),
}));
```

`updateDetails` must retain the current `game`. Do not persist the API state and do not import or modify the preview store.

- [ ] **Step 3: Rerun the store test**

Run from `mobileapp/`: `node --test tests/lobbies/lobbyStore.test.cjs`

Expected: all store assertions pass.

- [ ] **Step 4: Commit the store**

```bash
git add mobileapp/src/stores/lobbyStore.ts mobileapp/tests/lobbies/lobbyStore.test.cjs
git commit -m "feat: add active lobby store" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 3: Build a localized real lobby room screen

**Files:**
- Create: `mobileapp/src/features/lobbies/LobbyRoomScreen.tsx`
- Create: `mobileapp/src/features/lobbies/lobbyRoom.styles.ts`
- Modify: `mobileapp/src/i18n/locales/en.json`
- Modify: `mobileapp/src/i18n/locales/el.json`
- Test: `mobileapp/tests/lobbies/dataScreens.test.cjs`

**Interfaces:**
- Consumes these exact props:

```ts
type LobbyRoomScreenProps = {
  details: LobbyDetails | null;
  game: PreparedGame | null;
  currentAccountId: number;
  loading: boolean;
  loadError?: string;
  mutationError?: string;
  mutating: boolean;
  onRetry(): void;
  onSetReadiness(ready: boolean): void;
  onStart(): void;
};
```

- Renders no preview/simulation controls.

- [ ] **Step 1: Add failing screen tests**

Extend `dataScreens.test.cjs` to load `LobbyRoomScreen` with the existing `screen` helper and assert that it renders lobby and selected-game data, the current participant's role/readiness, readiness controls only for an unstarted City lobby, and the start button only for a ready Game Master. Also assert that a null game displays the unconfigured state, a started lobby displays its session ID, and loading/error states expose loading/retry UI. Use the existing `elements()` helper to inspect rendered elements and invoke the ready/start button callbacks.

For the ready-state assertion, render a waiting City lobby with the current account as a non-ready participant and check that the callback receives `true`:

```js
const readiness = [];
const currentAccount = { id: 5 };
const cityLobby = {
  id: 8,
  game: { id: 7, version: 3, mode: 'city', title: 'Prepared game' },
  status: 'waiting',
  capacity: 2,
  playerCount: 1,
  followUpsEnabled: false,
  everyoneReady: false,
  participants: [{ accountId: 5, gameMaster: true, ready: false, teamNumber: 1 }],
  playSessionId: null,
  startedAt: null,
  deadline: null,
};
const cityGame = {
  id: 7, version: 3, mode: 'city', title: 'Prepared game', description: 'City game',
  demo: true, premium: false,
  settings: {
    durationMinutes: 30, playerCapacity: 2, threadCount: 1, locationsPerThread: [1],
    maxActiveThreads: 1, optionalFollowUpsUnscored: false, teamCount: 1, playersPerTeam: 2,
  },
};
const tree = elements(LobbyRoomScreen({
  details: cityLobby,
  game: cityGame,
  currentAccountId: currentAccount.id,
  loading: false,
  mutating: false,
  onRetry() {},
  onSetReadiness: (ready) => readiness.push(ready),
  onStart() {},
}));
const ready = tree.find((node) => node.type.name === 'Button' && node.props.label === 'lobbyRoom.markReady');
assert.ok(ready);
ready.props.onPress();
assert.deepEqual(readiness, [true]);
```

Run from `mobileapp/`: `node --test tests/lobbies/dataScreens.test.cjs`

Expected: the new tests fail because `LobbyRoomScreen` does not exist.

- [ ] **Step 2: Add paired i18n keys**

Add this `lobbyRoom` section to both locale JSON files, translating the English values into Greek in `el.json`. Keep interpolation placeholders identical:

```json
{
  "title": "Expedition Lobby",
  "loading": "Loading expedition...",
  "game": "Selected game",
  "version": "Version {{version}}",
  "cityMode": "City Exploration",
  "museumMode": "Museum",
  "duration": "Duration Cap",
  "capacity": "Player Capacity",
  "capacityValue": "{{count}} players",
  "party": "Team Structure",
  "partyValue": "Each team has {{players}} players ({{teams}} teams)",
  "activeThreads": "Active Thread Limit",
  "activeThreadValue_one": "{{count}} active thread",
  "activeThreadValue_other": "{{count}} active threads",
  "questions": "Questions",
  "questionCount": "{{count}}",
  "participants": "Explorers",
  "you": "You",
  "gameMaster": "Game Master",
  "explorer": "Explorer {{number}}",
  "ready": "Ready",
  "notReady": "Not ready",
  "markReady": "I'm ready",
  "markNotReady": "I'm not ready",
  "start": "Start expedition",
  "waitingForReady": "All explorers must be ready before starting.",
  "started": "Expedition started",
  "session": "Session #{{id}}",
  "startedNoSession": "The lobby started, but the session ID is not available yet.",
  "unconfigured": "This lobby has no selected prepared game.",
  "versionUnavailable": "The selected game version is unavailable.",
  "status": "Status",
  "statusWaiting": "Waiting to start",
  "statusInRoute": "In progress",
  "statusUnknown": "Unknown status"
}
```

Use these Greek values in `el.json`:

```json
{
  "title": "Λόμπι αποστολής",
  "loading": "Φόρτωση αποστολής...",
  "game": "Επιλεγμένο παιχνίδι",
  "version": "Έκδοση {{version}}",
  "cityMode": "Εξερεύνηση πόλης",
  "museumMode": "Μουσείο",
  "duration": "Όριο διάρκειας",
  "capacity": "Χωρητικότητα παικτών",
  "capacityValue": "{{count}} παίκτες",
  "party": "Σύνθεση ομάδας",
  "partyValue": "Κάθε ομάδα έχει {{players}} παίκτες ({{teams}} ομάδες)",
  "activeThreads": "Όριο ενεργών νημάτων",
  "activeThreadValue_one": "{{count}} ενεργό νήμα",
  "activeThreadValue_other": "{{count}} ενεργά νήματα",
  "questions": "Ερωτήσεις",
  "questionCount": "{{count}}",
  "participants": "Εξερευνητές",
  "you": "Εσύ",
  "gameMaster": "Αρχηγός παιχνιδιού",
  "explorer": "Εξερευνητής {{number}}",
  "ready": "Έτοιμος",
  "notReady": "Μη έτοιμος",
  "markReady": "Είμαι έτοιμος",
  "markNotReady": "Δεν είμαι έτοιμος",
  "start": "Έναρξη αποστολής",
  "waitingForReady": "Όλοι οι εξερευνητές πρέπει να δηλώσουν ετοιμότητα πριν από την έναρξη.",
  "started": "Η αποστολή ξεκίνησε",
  "session": "Συνεδρία #{{id}}",
  "startedNoSession": "Η αποστολή ξεκίνησε, αλλά το αναγνωριστικό συνεδρίας δεν είναι ακόμη διαθέσιμο.",
  "unconfigured": "Αυτό το λόμπι δεν έχει επιλεγμένο προετοιμασμένο παιχνίδι.",
  "versionUnavailable": "Η επιλεγμένη έκδοση παιχνιδιού δεν είναι διαθέσιμη.",
  "status": "Κατάσταση",
  "statusWaiting": "Αναμονή για έναρξη",
  "statusInRoute": "Σε εξέλιξη",
  "statusUnknown": "Άγνωστη κατάσταση"
}
```

- [ ] **Step 3: Implement the callback-driven room screen**

Use existing primitives (`ScrollView`, `Card`, `Badge`, `Button`, `DetailRow`, `Notice`) and the existing feature style conventions. The current DTO contains account IDs but no participant names: label the current account as “You” and other participants as “Explorer {{number}}” in participant order. Show selected game title, mode, version, and its settings. After guarding the `details === null` loading/error case, derive controls as follows:

```ts
const currentParticipant = details.participants.find(
  (participant) => participant.accountId === currentAccountId,
);
const started = details.playSessionId !== null || details.status === 'inRoute';
const canSetReadiness = game?.mode === 'city' && !!currentParticipant && !started;
const canStart = !!game && !!currentParticipant?.gameMaster && details.everyoneReady && !started;
```

Render a loading indicator whenever `loading` is true, including while stale details remain visible. Show lobby status outside the selected-game block so it remains visible for unconfigured/version-mismatched lobbies; map `waiting` and `inRoute` to the localized status keys and use `statusUnknown` for other values. For configured City lobbies, expose the current participant's ready/unready action. For Museum lobbies, display backend readiness without a manual readiness action. A lobby with `game === null` must show its unavailable-game message and no mutation controls. A started lobby with a session ID shows it; a started lobby without one uses `startedNoSession`, never an empty description. Disable mutation buttons while `mutating` and display `loadError`/`mutationError` explicitly.

Use the new `lobbyRoom` keys above for all settings labels/values and mode badges. Do not change the existing `gameSettings.*` or `lobbies.cityTab`/`museumTab` translations; their Greek strings are intentionally user-owned and must remain unchanged.

- [ ] **Step 4: Rerun lobby screen tests**

Run from `mobileapp/`: `node --test tests/lobbies/dataScreens.test.cjs`

Expected: the new screen tests and existing lobby/join screen tests pass.

- [ ] **Step 5: Commit the room UI**

```bash
git add mobileapp/src/features/lobbies/LobbyRoomScreen.tsx mobileapp/src/features/lobbies/lobbyRoom.styles.ts mobileapp/src/i18n/locales/en.json mobileapp/src/i18n/locales/el.json mobileapp/tests/lobbies/dataScreens.test.cjs
git commit -m "feat: add localized backend lobby room" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 4: Connect lobby entry, loading, and mutations

**Files:**
- Modify: `mobileapp/app/lobbies/index.tsx`
- Modify: `mobileapp/app/lobbies/lobby.tsx`
- Modify: `mobileapp/app/_layout.tsx`
- Test: `mobileapp/tests/navigation/routes.test.cjs`
- Test: `mobileapp/tests/navigation/apiRoutes.test.cjs`

**Interfaces:**
- Consumes `LobbiesApi.details(id)`, `LobbiesApi.setReadiness(id, ready)`, `LobbiesApi.start(id)`, `GamesApi.details(gameId)`, `useLobbyStore.setActiveLobby(details, game)`, `useLobbyStore.updateDetails(details)`, and `LobbyRoomScreen` from Tasks 1–3.
- Lobby-card entry navigates with `{ pathname: '/lobbies/lobby', params: { lobbyId: String(lobby.id) } }`.
- Lobby room route validates `lobbyId`, loads details then the matching prepared game, and updates store from each successful mutation.

- [ ] **Step 1: Add failing entry and route tests**

In `routes.test.cjs`, render `PersonalLobbiesRoute`, invoke the `onOpenLobby` callback passed to `PersonalLobbiesScreen` with a summary whose ID is `8`, and assert:

```js
const screen = Route();
screen.props.onOpenLobby({ id: 8 });
assert.deepEqual(calls, [{
  pathname: '/lobbies/lobby',
  params: { lobbyId: '8' },
}]);
```

In `apiRoutes.test.cjs`, add route tests asserting calls and outcomes for lobby details followed by game details, a null selected game (no game request), version mismatch (no mismatched game stored), API error and retry, readiness response update, start response update while the route remains on the room, and a mutation response whose selected game does not match the stored game (retain old details and show the version error). Retain the existing invitation-join assertion that success returns to `/lobbies`.

Run from `mobileapp/`: `node --test tests/navigation/routes.test.cjs tests/navigation/apiRoutes.test.cjs`

Expected: new assertions fail because the real lobby route is not wired.

- [ ] **Step 2: Wire list navigation and authenticated routing**

In `app/lobbies/index.tsx`, remove the unused store read and wire the child’s existing `onOpenLobby` prop:

```tsx
onOpenLobby={(lobby) => router.push({
  pathname: '/lobbies/lobby',
  params: { lobbyId: String(lobby.id) },
})}
```

Do not change the preview callback. Add `<Stack.Screen name="lobbies/lobby" />` inside the authenticated route group in `_layout.tsx`.

- [ ] **Step 3: Implement route loading and mutations**

Replace the preview-only implementation in `app/lobbies/lobby.tsx` with the real route; the local preview remains at `/preview/lobby`. Parse `lobbyId` as a positive safe integer and redirect invalid values to `/lobbies`. On route entry and retry, clear stale active data, call `LobbiesApi.details(id)`, then call `GamesApi.details(details.game.id)` only when the lobby has a selected game. Compare game ID/version with the lobby selection before storing; show the localized version-unavailable error on mismatch. Use the existing `ApiError` translation pattern for request failures, keep retry available, and guard async state updates after unmount.

Use `useAuthStore` to pass the current numeric account ID to `LobbyRoomScreen`. Implement the load and mutation handlers with the APIs and store actions named above. Successful load stores details and the matching game (or `null`). Before applying a readiness or start response, verify its selected game ID/version matches the stored game; on mismatch, show the localized version-unavailable error and retain the prior details. Apply matching responses with `updateDetails(response)`. Keep request and mutation failures visible without changing stored details, disable duplicate submissions while a mutation is pending, and do not navigate after start. The load flow must distinguish a version mismatch from an `ApiError`:

```ts
const details = await lobbiesApi.details(id);
const game = details.game ? await gamesApi.details(details.game.id) : null;
if (details.game && (!game || game.id !== details.game.id || game.version !== details.game.version)) {
  setLoadError(t('lobbyRoom.versionUnavailable'));
  return;
}
useLobbyStore.getState().setActiveLobby(details, game);
```

Catch request failures with the existing localized distinction, and only update route state while the effect remains active:

```ts
catch (requestError: unknown) {
  if (!active) return;
  setLoadError(requestError instanceof ApiError
    ? t('api.requestFailed', { status: requestError.status })
    : t('api.networkFailed'));
} finally {
  if (active) setLoading(false);
}
```

- [ ] **Step 4: Rerun navigation and API-route tests**

Run from `mobileapp/`: `node --test tests/navigation/routes.test.cjs tests/navigation/apiRoutes.test.cjs`

Expected: the new lobby entry, loading, mutation, and existing join-flow tests pass.

- [ ] **Step 5: Run mobile typecheck and all focused tests**

Run from `mobileapp/`:

```bash
node --test tests/api/client.test.cjs tests/lobbies/dataScreens.test.cjs tests/lobbies/lobbyStore.test.cjs tests/navigation/apiRoutes.test.cjs tests/navigation/routes.test.cjs
npm run typecheck
```

Expected: all selected tests pass and TypeScript reports no errors.

- [ ] **Step 6: Commit route integration**

```bash
git add mobileapp/app/lobbies/index.tsx mobileapp/app/lobbies/lobby.tsx mobileapp/app/_layout.tsx mobileapp/tests/navigation/routes.test.cjs mobileapp/tests/navigation/apiRoutes.test.cjs
git commit -m "feat: connect lobby room to backend" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
