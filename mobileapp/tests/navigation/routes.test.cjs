const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function load(filename, params = {}, storeState = {}) {
  const calls = [];
  const previewState = {
    resetCalls: 0,
    reset() {
      this.resetCalls++;
      calls.push({ resetPreview: true });
    },
  };
  const useExpeditionPreviewStore = (select) => select ? select(previewState) : previewState;
  useExpeditionPreviewStore.getState = () => previewState;
  const state = {
    mode: 'city',
    refreshVersion: 0,
    account: null,
    status: 'anonymous',
    setMode: (mode) => calls.push({ setMode: mode }),
    refreshLobbies: () => calls.push({ refreshLobbies: true }),
    ...storeState,
  };
  const useAuthStore = (select) => select ? select(state) : state;
  useAuthStore.getState = () => state;
  const navigate = (href) => calls.push(href);
  const component = loadModule(path.join(root, filename), {
    'expo-router': {
      useRouter: () => ({ push: navigate, navigate }),
      useLocalSearchParams: () => params,
      Redirect: 'Redirect',
    },
    react: {
      ...React,
      useEffect: () => {},
      useMemo: (factory) => factory(),
      useState: (initial) => [initial, () => {}],
      useRef: (initial) => ({ current: initial }),
    },
    '../../src/api/client': { HttpClient: class HttpClient {}, ApiError: class ApiError extends Error {} },
    '../../src/api/sessionClient': { getSessionClient: () => ({}) },
    '../../src/api/lobbies': { LobbiesApi: class LobbiesApi { list() { return Promise.resolve([]); } } },
    '../api/client': { ApiError: class ApiError extends Error {} },
    '../features/auth/session': { signOut: async () => {} },
    '../stores/authStore': { useAuthStore },
    '../../src/stores/lobbyModeStore': {
      useLobbyModeStore: (select) => (select ? select(state) : state),
      parseLobbyMode: (value) => (value === 'city' || value === 'museum' ? value : undefined),
    },
    '../../src/stores/expeditionPreviewStore': { useExpeditionPreviewStore },
    '../src/stores/lobbyModeStore': {
      useLobbyModeStore: (select) => (select ? select(state) : state),
      parseLobbyMode: (value) => (value === 'city' || value === 'museum' ? value : undefined),
    },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
  }).default;
  return { component, calls, previewState };
}

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}

function loadLoginRoute({ account = null, signIn = async () => {} } = {}) {
  const calls = [];
  const values = [];
  const state = { account, status: account ? 'authenticated' : 'anonymous' };
  class ApiError extends Error {
    constructor(status) { super(); this.status = status; }
  }
  let stateIndex = 0;
  const ref = { current: false };
  const useAuthStore = (select) => select ? select(state) : state;
  useAuthStore.getState = () => state;
  const route = loadModule(path.join(root, 'app/login.tsx'), {
    'expo-router': { useRouter: () => ({ replace: (path) => calls.push(path) }) },
    react: {
      ...React,
      useState: (initial) => {
        const index = stateIndex++;
        if (index === values.length) values.push(initial);
        return [values[index], (value) => { values[index] = value; }];
      },
      useRef: () => ref,
    },
    '../src/api/client': { ApiError },
    '../src/features/auth/LoginScreen': { __esModule: true, default: 'LoginScreen' },
    '../src/features/auth/session': { signIn },
    '../src/stores/authStore': { useAuthStore },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
  }).default;
  const component = () => { stateIndex = 0; return route(); };
  return { component, calls, state, ApiError };
}

function loadRoot({ account = null, status = account ? 'authenticated' : 'anonymous', restore = () => {}, state: providedState, pathname = '/' } = {}) {
  const state = providedState ?? {
    account, status,
    setSession(value, nextStatus) { this.account = value; this.status = nextStatus; },
  };
  const useAuthStore = (select) => select ? select(state) : state;
  useAuthStore.getState = () => state;
  function Stack() {}
  Stack.Protected = 'Protected';
  Stack.Screen = 'Screen';
  let effectRan = false;
  const component = loadModule(path.join(root, 'app/_layout.tsx'), {
    '@expo-google-fonts/inter': {
      Inter_400Regular: {}, Inter_500Medium: {}, Inter_700Bold: {},
    },
    '@expo-google-fonts/outfit': {
      Outfit_400Regular: {}, Outfit_500Medium: {}, Outfit_700Bold: {},
    },
    'expo-font': { useFonts: () => [true, null] },
    'expo-router': { Stack, usePathname: () => state.pathname ?? pathname },
    react: { ...React, useEffect: (effect) => { if (!effectRan) { effectRan = true; effect(); } } },
    'react-native': {
      ActivityIndicator: 'ActivityIndicator', Text: 'Text', View: 'View',
      StyleSheet: { create: (styles) => styles },
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '../src/components/Button': { __esModule: true, default: 'Button' },
    '../src/components/Notice': { __esModule: true, default: 'Notice' },
    '../src/features/auth/session': { restoreSession: restore },
    '../src/features/auth/auth.styles': { authStyles: {} },
    '../src/i18n': {},
    '../src/stores/authStore': { useAuthStore },
    '../stores/authStore': { useAuthStore },
    '../features/auth/session': { signOut: async () => {} },
    '../src/theme/tokens': { theme: { colors: { primaryContainer: '#0d5eaf' } } },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
  }).default;
  return { component, state };
}

test('mode cards open City and Museum lobbies through the index route', () => {
  const { component: Index, calls } = load('app/index.tsx');
  const screen = Index();
  assert.ok(!nodes(screen.type(screen.props)).some((node) => node.type.name === 'AppChrome'));
  const cards = screen.type(screen.props).props.children;
  for (const [index, mode] of ['city', 'museum'].entries()) {
    const card = cards[index].type(cards[index].props);
    const pressable = card.type(card.props);
    assert.equal(pressable.type, 'Pressable');
    pressable.props.onPress();
    assert.deepEqual(calls.slice(index * 2, index * 2 + 2), [{ setMode: mode }, '/lobbies']);
  }
});

test('lobby buttons open Join in either mode and the catalog only in City mode', () => {
  for (const mode of ['city', 'museum']) {
    const { component: Route, calls } = load('app/lobbies/index.tsx', {}, { mode });
    const screen = Route();
    const buttons = nodes(screen.type(screen.props)).filter((node) => node.type.name === 'Button');
    const join = buttons.find((button) => button.props.label === 'lobbies.join');
    const joinPressable = join.type(join.props);
    assert.equal(joinPressable.props.disabled, false);
    joinPressable.props.onPress();
    assert.equal(calls[0], '/lobbies/join');
    const create = buttons.find((button) => button.props.label === 'lobbies.create');
    const createPressable = create.type(create.props);
    assert.equal(createPressable.props.disabled, mode === 'museum');
    if (mode === 'city') {
      createPressable.props.onPress();
      assert.equal(calls[1], '/lobbies/create');
    }
  }
});

test('City preview entry opens the local preview route without an API action', () => {
  const { component: Route, calls, previewState } = load('app/lobbies/index.tsx', {}, { mode: 'city' });
  const route = Route();
  const buttons = nodes(route.type(route.props)).filter((node) => node.type.name === 'Button');
  const preview = buttons.find((button) => button.props.label === 'lobbies.previewCity');
  assert.ok(preview);
  preview.props.onPress();
  assert.equal(previewState.resetCalls, 1);
  assert.deepEqual(calls, [{ resetPreview: true }, '/preview/lobby']);
});

test('lobby card opens the backend lobby room by ID', () => {
  const { component: Route, calls } = load('app/lobbies/index.tsx');
  Route().props.onOpenLobby({ id: 8 });
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{ pathname: '/lobbies/lobby', params: { lobbyId: '8' } }]);
});

test('switching lobby mode updates state without navigating', () => {
  const { component: Route, calls } = load('app/lobbies/index.tsx');
  Route().props.onSelectMode('museum');
  assert.deepEqual(calls, [{ setMode: 'museum' }]);
});

test('shared footer opens Explore and Personal Lobbies', () => {
  for (const mode of [undefined, 'city', 'museum']) {
    const { component: Chrome, calls } = load('src/components/AppChrome.tsx', { mode });
    const tree = Chrome({ activeTab: 'lobbies', children: 'Page content' });
    const items = nodes(tree);
    const explore = items.find((node) => node.type === 'Pressable' && node.props.accessibilityLabel === 'navigation.explore');
    const lobbies = items.find((node) => node.type === 'Pressable' && node.props.accessibilityLabel === 'navigation.lobbies');
    const archive = items.find((node) => node.type === 'Pressable' && node.props.accessibilityLabel === 'navigation.archive');
    assert.equal(explore.props.accessibilityState.selected, false);
    assert.equal(lobbies.props.accessibilityState.selected, true);
    assert.equal(archive.props.accessibilityState.selected, false);
    explore.props.onPress();
    assert.equal(calls[0], '/');
    lobbies.props.onPress();
    assert.equal(calls[1], '/lobbies');
    archive.props.onPress();
    assert.equal(calls[2], '/archive');
  }
});

test('startup opens login without making an identity request', (t) => {
  const { useAuthStore } = loadModule(path.join(root, 'src/stores/authStore.ts'));
  let requests = 0;
  t.mock.method(globalThis, 'fetch', () => {
    requests++;
    return new Promise(() => {});
  });
  const layout = loadRoot({
    state: useAuthStore.getState(),
    restore: () => fetch('https://example.test/api/auth/me'),
  });
  const tree = layout.component();
  assert.equal(requests, 0);
  const guards = nodes(tree).filter((node) => node.type === 'Protected');
  assert.deepEqual(guards.map((guard) => guard.props.guard), [true, false]);
  assert.equal(guards[0].props.children.props.name, 'login');
});

test('root protects every route by session identity', () => {
  const routes = [
    'index', 'lobbies/index', 'lobbies/create', 'lobbies/join', 'lobbies/lobby', 'lobbies/settings/[gameId]',
    'archive',
    'play/threads', 'play/clue', 'play/follow-ups', 'play/finish',
    'preview/lobby', 'preview/threads', 'preview/clue', 'preview/follow-ups', 'preview/finish',
  ];
  for (const [account, expected] of [[null, [true, false]], [{ id: 'account-id' }, [false, true]]]) {
    const root = loadRoot({ account });
    const tree = root.component();
    const guards = nodes(tree).filter((node) => node.type === 'Protected');
    assert.deepEqual(guards.map((guard) => guard.props.guard), expected);
    assert.deepEqual(nodes(tree).filter((node) => node.type === 'Screen').map((node) => node.props.name), ['login', ...routes]);
  }
});

test('authenticated navigation keeps the shell above the changing screen stack', () => {
  const layout = loadRoot({ account: { id: 'account-id' } });
  const explore = layout.component();
  assert.equal(explore.type.name, 'AppChrome');
  assert.equal(explore.props.activeTab, 'explore');
  assert.equal(explore.props.children.type.name, 'Stack');

  for (const pathname of [
    '/lobbies', '/lobbies/join', '/lobbies/create', '/lobbies/lobby', '/lobbies/settings/game-id',
    '/archive',
    '/play/threads', '/play/clue', '/play/follow-ups', '/play/finish',
    '/preview/lobby', '/preview/threads', '/preview/clue', '/preview/follow-ups', '/preview/finish', '/',
  ]) {
    layout.state.pathname = pathname;
    const next = layout.component();
    assert.equal(next.type, explore.type);
    assert.equal(next.key, explore.key);
    assert.equal(next.props.children.type, explore.props.children.type);
    const expectedTab = pathname === '/archive' ? 'archive' : pathname === '/' ? 'explore' : 'lobbies';
    assert.equal(next.props.activeTab, expectedTab);
  }

  layout.state.account = null;
  const login = layout.component();
  assert.equal(login.type.name, 'Stack');
  assert.deepEqual(nodes(login).filter((node) => node.type === 'Protected').map((node) => node.props.guard), [true, false]);
});

test('login replaces the route only after the account is established', async () => {
  let loaded;
  const account = { id: 'account-id', email: 'explorer@example.test', username: null };
  loaded = loadLoginRoute({ signIn: async () => { loaded.state.account = account; } });
  let login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  login.props.onEmailChange('explorer@example.test');
  login.props.onPasswordChange('test-only-value');
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  await login.props.onSubmit();
  assert.deepEqual(loaded.calls, ['/']);

  loaded = loadLoginRoute({ signIn: async () => {} });
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  login.props.onEmailChange('explorer@example.test');
  login.props.onPasswordChange('test-only-value');
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  await login.props.onSubmit();
  assert.deepEqual(loaded.calls, []);
  assert.equal(nodes(loaded.component()).find((node) => node.type === 'LoginScreen').props.error, 'auth.signInFailed');
});

test('login distinguishes invalid credentials and suppresses duplicate submits', async () => {
  let loaded;
  loaded = loadLoginRoute({ signIn: async () => { throw new loaded.ApiError(401); } });
  let login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  login.props.onEmailChange('explorer@example.test');
  login.props.onPasswordChange('test-only-value');
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  await login.props.onSubmit();
  assert.equal(nodes(loaded.component()).find((node) => node.type === 'LoginScreen').props.error, 'auth.invalidCredentials');

  let finish;
  let calls = 0;
  loaded = loadLoginRoute({ signIn: () => { calls++; return new Promise((resolve) => { finish = resolve; }); } });
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  login.props.onEmailChange('explorer@example.test');
  login.props.onPasswordChange('test-only-value');
  login = nodes(loaded.component()).find((node) => node.type === 'LoginScreen');
  const first = login.props.onSubmit();
  const duplicate = login.props.onSubmit();
  assert.equal(calls, 1);
  finish();
  await Promise.all([first, duplicate]);
});

test('lobbies and archive routes apply valid deep-link mode params and ignore invalid ones', () => {
  for (const filename of ['app/lobbies/index.tsx', 'app/archive.tsx']) {
    for (const [param, expected] of [['museum', [{ setMode: 'museum' }]], ['city', [{ setMode: 'city' }]], ['unknown', []]]) {
      const calls = [];
      const state = {
        mode: 'city',
        refreshVersion: 0,
        setMode: (mode) => calls.push({ setMode: mode }),
        refreshLobbies: () => {},
      };
      const Route = loadModule(path.join(root, filename), {
        'expo-router': {
          useRouter: () => ({ push: () => {}, navigate: () => {} }),
          useLocalSearchParams: () => ({ mode: param }),
          useFocusEffect: () => {},
          Redirect: 'Redirect',
        },
        react: {
          ...React,
          useEffect: (effect) => effect(),
          useCallback: (fn) => fn,
          useMemo: (factory) => factory(),
          useState: (initial) => [initial, () => {}],
        },
        '../../src/api/client': { HttpClient: class HttpClient {}, ApiError: class ApiError extends Error {} },
        '../../src/api/sessionClient': { getSessionClient: () => ({}) },
        '../../src/api/lobbies': { LobbiesApi: class LobbiesApi { list() { return Promise.resolve([]); } } },
        '../src/api/client': { HttpClient: class HttpClient {}, ApiError: class ApiError extends Error {} },
        '../src/api/sessionClient': { getSessionClient: () => ({}) },
        '../src/api/lobbies': { LobbiesApi: class LobbiesApi { list() { return Promise.resolve([]); } } },
        '../../src/stores/lobbyModeStore': {
          useLobbyModeStore: (select) => select(state),
          parseLobbyMode: (value) => (value === 'city' || value === 'museum' ? value : undefined),
        },
        '../src/stores/lobbyModeStore': {
          useLobbyModeStore: (select) => select(state),
          parseLobbyMode: (value) => (value === 'city' || value === 'museum' ? value : undefined),
        },
        '../../src/stores/expeditionPreviewStore': { useExpeditionPreviewStore: () => () => {} },
        'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
      }).default;
      Route();
      assert.deepEqual(calls, expected);
    }
  }
});

test('parameterized play and lobby routes redirect when deep-link IDs are missing or invalid', () => {
  const cases = [
    ['app/play/threads.tsx', { sessionId: 'abc' }, '/lobbies'],
    ['app/play/follow-ups.tsx', { sessionId: '0' }, '/lobbies'],
    ['app/play/finish.tsx', {}, '/lobbies'],
    ['app/lobbies/lobby.tsx', { lobbyId: '1.5' }, '/lobbies'],
    ['app/lobbies/settings/[gameId].tsx', { gameId: 'not-a-number' }, '/lobbies/create'],
  ];
  for (const [filename, params, expectedHref] of cases) {
    const state = {
      mode: 'city',
      refreshVersion: 0,
      account: { id: 1 },
      details: null,
      setDetails: () => {},
      setMode: () => {},
      refreshLobbies: () => {},
    };
    const Route = loadModule(path.join(root, filename), {
      'expo-router': {
        useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, canGoBack: () => false }),
        useLocalSearchParams: () => params,
        useFocusEffect: () => {},
        Redirect: 'Redirect',
      },
      react: {
        ...React,
        useEffect: () => {},
        useCallback: (fn) => fn,
        useMemo: (factory) => factory(),
        useState: (initial) => [initial, () => {}],
      },
      '../../src/api/client': { HttpClient: class HttpClient {}, ApiError: class ApiError extends Error {} },
      '../../src/api/sessionClient': { getSessionClient: () => ({}) },
      '../../src/api/playSessions': { PlaySessionsApi: class PlaySessionsApi {} },
      '../../src/api/lobbies': { LobbiesApi: class LobbiesApi {} },
      '../../../src/api/client': { HttpClient: class HttpClient {}, ApiError: class ApiError extends Error {} },
      '../../../src/api/sessionClient': { getSessionClient: () => ({}) },
      '../../../src/api/games': { GamesApi: class GamesApi {} },
      '../../../src/api/lobbies': { LobbiesApi: class LobbiesApi {} },
      '../../src/stores/authStore': { useAuthStore: (select) => select(state) },
      '../../src/features/expedition/usePlaySessionController': {
        usePlaySessionController: () => ({
          session: null,
          loading: false,
          countdown: { formatted: '', expired: false },
          offline: false,
          superseded: false,
          locked: false,
          load: () => {},
          takeover: () => {},
          run: () => {},
        }),
      },
      '../../src/stores/lobbyStore': { useLobbyStore: (select) => select(state) },
      '../../src/stores/lobbyModeStore': { useLobbyModeStore: (select) => select(state) },
      '../../../src/stores/lobbyModeStore': { useLobbyModeStore: (select) => select(state) },
      'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    }).default;
    const result = Route();
    assert.equal(result.type, 'Redirect');
    assert.equal(result.props.href, expectedHref);
  }
});
