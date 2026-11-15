const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

const game = {
  id: 9007199254740991,
  version: 3,
  mode: 'city',
  title: 'Prepared game',
  description: 'Backend description',
  demo: false,
  premium: false,
  settings: {
    durationMinutes: 45,
    playerCapacity: 2,
    threadCount: 2,
    locationsPerThread: [1, 2],
    maxActiveThreads: 1,
    optionalFollowUpsUnscored: false,
    teamCount: 1,
    playersPerTeam: 2,
  },
};

function baseOverrides(state, calls) {
  return {
    'expo-router': {
      useRouter: () => ({
        push: (href) => calls.push(href),
        replace: (href) => calls.push(href),
      }),
      useLocalSearchParams: () => ({ gameId: String(game.id) }),
      Redirect: 'Redirect',
    },
    react: {
      ...React,
      useMemo: (factory) => factory(),
      useState: (initial) => [initial, () => {}],
    },
    '../../src/api/client': {
      HttpClient: class HttpClient {},
      ApiError: class ApiError extends Error {},
    },
    '../../src/api/sessionClient': { getSessionClient: () => ({}) },
    '../../../src/api/client': {
      HttpClient: class HttpClient {},
      ApiError: class ApiError extends Error {},
    },
    '../../../src/api/sessionClient': { getSessionClient: () => ({}) },
    '../../src/stores/lobbyModeStore': {
      useLobbyModeStore: (select) => select(state),
    },
    '../../../src/stores/lobbyModeStore': {
      useLobbyModeStore: (select) => select(state),
    },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
  };
}

test('lobby route requests the selected mode', async () => {
  const calls = [];
  const state = {
    mode: 'museum',
    refreshVersion: 0,
    setMode() {},
    refreshLobbies() {},
  };
  const overrides = baseOverrides(state, calls);
  overrides.react.useEffect = (effect) => effect();
  overrides['../../src/api/lobbies'] = {
    LobbiesApi: class LobbiesApi {
      list(mode) {
        calls.push({ listMode: mode });
        return Promise.resolve([]);
      }
    },
  };
  overrides['../../src/features/lobbies/PersonalLobbiesScreen'] = {
    default: 'PersonalLobbiesScreen',
  };

  const Route = loadModule(path.join(root, 'app/lobbies/index.tsx'), overrides).default;
  Route();
  await new Promise((resolve) => setImmediate(resolve));

  assert.ok(calls.some((call) => call.listMode === 'museum'));
});

test('game settings route creates the fetched game with backend-derived settings', async () => {
  const calls = [];
  const stateValues = [];
  const state = {
    mode: 'city',
    refreshVersion: 0,
    setMode: (mode) => calls.push({ setMode: mode }),
    refreshLobbies: () => calls.push({ refreshLobbies: true }),
  };
  let stateIndex = 0;
  let effectStarted = false;
  const overrides = baseOverrides(state, calls);
  overrides.react.useState = (initial) => {
    const index = stateIndex++;
    if (!(index in stateValues)) stateValues[index] = initial;
    return [
      stateValues[index],
      (value) => {
        stateValues[index] = typeof value === 'function' ? value(stateValues[index]) : value;
      },
    ];
  };
  overrides.react.useEffect = (effect) => {
    if (!effectStarted) {
      effectStarted = true;
      effect();
    }
  };
  overrides['../../../src/api/games'] = {
    GamesApi: class GamesApi {
      details(id) {
        assert.equal(id, game.id);
        return Promise.resolve(game);
      }
    },
  };
  overrides['../../../src/api/lobbies'] = {
    LobbiesApi: class LobbiesApi {
      create(input) {
        calls.push({ create: input });
        return Promise.resolve({});
      }
    },
  };
  overrides['../../../src/features/games/GameSettingsScreen'] = {
    default: 'GameSettingsScreen',
  };

  const Route = loadModule(path.join(root, 'app/lobbies/settings/[gameId].tsx'), overrides).default;
  const render = () => {
    stateIndex = 0;
    return Route();
  };
  render();
  await new Promise((resolve) => setImmediate(resolve));
  const screen = render();
  assert.equal(screen.props.game.id, game.id);
  await screen.props.onCreate();

  assert.equal(calls.length, 4);
  assert.equal(calls[0].create.gameId, game.id);
  assert.equal(calls[0].create.version, game.version);
  assert.equal(calls[0].create.followUpsEnabled, false);
  assert.equal(calls[1].setMode, 'city');
  assert.deepEqual(calls[2], { refreshLobbies: true });
  assert.equal(calls[3], '/lobbies');
});

test('successful Museum join selects Museum, refreshes the list, and returns to it', async () => {
  const calls = [];
  const state = {
    mode: 'city',
    refreshVersion: 0,
    setMode: (mode) => calls.push({ setMode: mode }),
    refreshLobbies: () => calls.push({ refreshLobbies: true }),
  };
  const lobby = { game: { mode: 'museum' } };
  const overrides = baseOverrides(state, calls);
  overrides.react.useState = (initial) => [initial, () => {}];
  overrides['../../src/api/lobbies'] = {
    LobbiesApi: class LobbiesApi {
      join(token) {
        calls.push({ join: token });
        return Promise.resolve(lobby);
      }
    },
  };
  overrides['../../src/features/lobbies/JoinLobbyScreen'] = {
    default: 'JoinLobbyScreen',
  };

  const Route = loadModule(path.join(root, 'app/lobbies/join.tsx'), overrides).default;
  const screen = Route();
  await screen.props.onJoin('AB12CD34');

  assert.deepEqual(calls, [
    { join: 'AB12CD34' },
    { setMode: 'museum' },
    { refreshLobbies: true },
    '/lobbies',
  ]);
});

function loadLobbyRoom({ params = { lobbyId: '8' }, lobbiesApi = {}, gamesApi = {} } = {}) {
  const calls = [];
  const values = [];
  let stateIndex = 0;
  class ApiError extends Error {
    constructor(status) { super(); this.status = status; }
  }
  const store = {
    details: null,
    game: null,
    setActiveLobby(details, loadedGame) { this.details = details; this.game = loadedGame; },
    updateDetails(details) { this.details = details; },
    clear() { this.details = null; this.game = null; },
  };
  const useLobbyStore = (select) => select(store);
  useLobbyStore.getState = () => store;
  const overrides = baseOverrides({}, calls);
  overrides['expo-router'].useLocalSearchParams = () => params;
  overrides.react.useState = (initial) => {
    const index = stateIndex++;
    if (!(index in values)) values[index] = initial;
    return [values[index], (value) => { values[index] = value; }];
  };
  const refs = [];
  let refIndex = 0;
  overrides.react.useRef = (initial) => (refs[refIndex++] ??= { current: initial });
  let lastDeps;
  let cleanup;
  overrides.react.useEffect = (effect, deps) => {
    const key = deps.join();
    if (key !== lastDeps) { lastDeps = key; cleanup?.(); cleanup = effect(); }
  };
  overrides['../../src/api/client'] = { ApiError };
  overrides['../../src/api/lobbies'] = {
    LobbiesApi: class { constructor() { Object.assign(this, lobbiesApi); } },
  };
  overrides['../../src/api/games'] = {
    GamesApi: class { constructor() { Object.assign(this, gamesApi); } },
  };
  overrides['../../src/features/lobbies/LobbyRoomScreen'] = { default: 'LobbyRoomScreen' };
  overrides['../../src/stores/authStore'] = {
    useAuthStore: (select) => select({ account: { id: 5 } }),
  };
  overrides['../../src/stores/lobbyStore'] = { useLobbyStore };
  const Route = loadModule(path.join(root, 'app/lobbies/lobby.tsx'), overrides).default;
  const render = () => { stateIndex = 0; refIndex = 0; return Route(); };
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  return { render, settle, store, calls, ApiError };
}

const selected = { id: game.id, version: game.version };
const lobbyDetails = (overrides = {}) => ({ id: 8, game: selected, ...overrides });

test('lobby room loads details then the matching game', async () => {
  const room = loadLobbyRoom({
    lobbiesApi: { details: (id) => { room.calls.push({ details: id }); return Promise.resolve(lobbyDetails()); } },
    gamesApi: { details: (id) => { room.calls.push({ game: id }); return Promise.resolve(game); } },
  });
  room.render();
  await room.settle();
  const screen = room.render();
  assert.deepEqual(room.calls, [{ details: 8 }, { game: game.id }]);
  assert.equal(room.store.game, game);
  assert.equal(screen.props.currentAccountId, 5);
  assert.equal(screen.props.loading, false);
});

test('lobby room skips the game request without a selected game', async () => {
  const room = loadLobbyRoom({
    lobbiesApi: { details: () => Promise.resolve(lobbyDetails({ game: null })) },
    gamesApi: { details: () => { throw new Error('unexpected'); } },
  });
  room.render();
  await room.settle();
  assert.equal(room.store.details.game, null);
  assert.equal(room.store.game, null);
});

test('lobby room rejects a mismatched game version', async () => {
  const room = loadLobbyRoom({
    lobbiesApi: { details: () => Promise.resolve(lobbyDetails()) },
    gamesApi: { details: () => Promise.resolve({ ...game, version: game.version + 1 }) },
  });
  room.render();
  await room.settle();
  assert.equal(room.store.game, null);
  assert.equal(room.render().props.loadError, 'lobbyRoom.versionUnavailable');
});

test('lobby room surfaces a load error and retries', async () => {
  let attempts = 0;
  let room;
  room = loadLobbyRoom({
    lobbiesApi: {
      details: () => (++attempts === 1 ? Promise.reject(new room.ApiError(500)) : Promise.resolve(lobbyDetails({ game: null }))),
    },
  });
  room.render();
  await room.settle();
  const failed = room.render();
  assert.equal(failed.props.loadError, 'api.requestFailed');
  assert.equal(room.store.details, null);
  failed.props.onRetry();
  room.render();
  await room.settle();
  const retried = room.render();
  assert.equal(retried.props.loadError, undefined);
  assert.equal(attempts, 2);
  assert.equal(room.store.details.id, 8);
});

test('lobby room redirects an invalid lobby ID', () => {
  const room = loadLobbyRoom({ params: { lobbyId: '0' } });
  assert.equal(room.render().props.href, '/lobbies');
});

test('lobby room applies readiness and start responses and stays on the room', async () => {
  const ready = lobbyDetails({ ready: true });
  const started = lobbyDetails({ status: 'inRoute' });
  const room = loadLobbyRoom({
    lobbiesApi: {
      details: () => Promise.resolve(lobbyDetails()),
      setReadiness: (id, value) => { room.calls.push({ ready: [id, value] }); return Promise.resolve(ready); },
      start: (id) => { room.calls.push({ start: id }); return Promise.resolve(started); },
    },
    gamesApi: { details: () => Promise.resolve(game) },
  });
  room.render();
  await room.settle();
  await room.render().props.onSetReadiness(true);
  assert.equal(room.store.details, ready);
  await room.render().props.onStart();
  assert.equal(room.store.details, started);
  assert.deepEqual(room.calls, [{ ready: [8, true] }, { start: 8 }]);
});

test('lobby room keeps stored details on a mismatched or failed mutation', async () => {
  const original = lobbyDetails();
  let mode = 'mismatch';
  let room;
  room = loadLobbyRoom({
    lobbiesApi: {
      details: () => Promise.resolve(original),
      setReadiness: () => (mode === 'mismatch'
        ? Promise.resolve(lobbyDetails({ game: { ...selected, version: 99 } }))
        : Promise.reject(new room.ApiError(409))),
    },
    gamesApi: { details: () => Promise.resolve(game) },
  });
  room.render();
  await room.settle();
  await room.render().props.onSetReadiness(true);
  assert.equal(room.store.details, original);
  assert.equal(room.render().props.mutationError, 'lobbyRoom.versionUnavailable');
  mode = 'fail';
  await room.render().props.onSetReadiness(true);
  assert.equal(room.store.details, original);
  assert.equal(room.render().props.mutationError, 'api.requestFailed');
});

test('lobby room ignores a stale mutation response after the route changes', async () => {
  const params = { lobbyId: '8' };
  let resolveReady;
  const other = lobbyDetails({ id: 9 });
  const room = loadLobbyRoom({
    params,
    lobbiesApi: {
      details: (id) => Promise.resolve(id === 8 ? lobbyDetails() : other),
      setReadiness: () => new Promise((resolve) => { resolveReady = resolve; }),
    },
    gamesApi: { details: () => Promise.resolve(game) },
  });
  room.render();
  await room.settle();
  const pending = room.render().props.onSetReadiness(true);
  params.lobbyId = '9';
  room.render();
  await room.settle();
  resolveReady(lobbyDetails({ ready: true }));
  await pending;
  assert.equal(room.store.details, other);
  assert.equal(room.render().props.mutationError, undefined);
});

test('lobby room does not render a previous lobby while another route loads', async () => {
  const params = { lobbyId: '8' };
  const room = loadLobbyRoom({
    params,
    lobbiesApi: { details: (id) => (id === 8 ? Promise.resolve(lobbyDetails()) : new Promise(() => {})) },
    gamesApi: { details: () => Promise.resolve(game) },
  });
  room.render();
  await room.settle();
  assert.equal(room.render().props.details.id, 8);
  room.store.setActiveLobby(lobbyDetails(), game);
  params.lobbyId = '9';
  const screen = room.render();
  assert.equal(screen.props.details, null);
  assert.equal(screen.props.game, null);
});

test('lobby room blocks a synchronous duplicate mutation', async () => {
  let calls = 0;
  const room = loadLobbyRoom({
    lobbiesApi: {
      details: () => Promise.resolve(lobbyDetails()),
      setReadiness: () => { calls += 1; return new Promise(() => {}); },
    },
    gamesApi: { details: () => Promise.resolve(game) },
  });
  room.render();
  await room.settle();
  const screen = room.render();
  screen.props.onSetReadiness(true);
  screen.props.onSetReadiness(true);
  assert.equal(calls, 1);
});
