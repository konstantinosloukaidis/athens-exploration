const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

const game = {
  id: '00000000-0000-4000-8000-000000000001',
  version: 3,
  mode: 'city',
  title: 'Prepared game',
  description: 'Backend description',
  demo: false,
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
      useLocalSearchParams: () => ({ gameId: game.id }),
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
  await screen.props.onJoin('invitation-token');

  assert.deepEqual(calls, [
    { join: 'invitation-token' },
    { setMode: 'museum' },
    { refreshLobbies: true },
    '/lobbies',
  ]);
});
