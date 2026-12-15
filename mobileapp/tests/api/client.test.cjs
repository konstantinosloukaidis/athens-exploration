const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const baseUrl = 'https://example.test';
const csrf = (token) => Response.json({ token, headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' });

function setup(t, responses, unauthorized) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    const response = responses.shift();
    assert.ok(response, `Unexpected request: ${url}`);
    if (response instanceof Error) throw response;
    return response;
  });
  const { HttpClient, ApiError } = loadModule(path.join(root, 'src/api/client.ts'));
  const { AuthApi } = loadModule(path.join(root, 'src/api/auth.ts'));
  const { LobbiesApi } = loadModule(path.join(root, 'src/api/lobbies.ts'));
  const { GamesApi } = loadModule(path.join(root, 'src/api/games.ts'));
  const { AdminApi } = loadModule(path.join(root, 'src/api/admin.ts'));
  const client = new HttpClient(`${baseUrl}///`, unauthorized);
  return {
    client,
    auth: new AuthApi(client),
    lobbies: new LobbiesApi(client),
    games: new GamesApi(client),
    admin: new AdminApi(client),
    ApiError,
    calls,
  };
}

test('auth preserves form encoding, session cookies and fresh CSRF tokens', async (t) => {
  const { auth, calls } = setup(t, [
    csrf('test-only-before-login'), new Response(null, { status: 204 }),
    csrf('test-only-after-login'), new Response(null, { status: 204 }),
  ]);
  await auth.login('explorer@example.test', 'test-only+&=');
  await auth.logout();
  assert.deepEqual(calls.map((call) => call.url), [
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/auth/login`,
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/auth/logout`,
  ]);
  assert.ok(calls.every((call) => call.options.credentials === 'include'));
  assert.deepEqual(calls.map((call) => call.options.method), ['GET', 'POST', 'GET', 'POST']);
  assert.equal(calls[1].options.headers.get('Content-Type'), 'application/x-www-form-urlencoded');
  assert.equal(calls[1].options.headers.get('X-CSRF-TOKEN'), 'test-only-before-login');
  assert.equal(calls[3].options.headers.get('X-CSRF-TOKEN'), 'test-only-after-login');
  const form = new URLSearchParams(calls[1].options.body);
  assert.equal(form.get('email'), 'explorer@example.test');
  assert.equal(form.get('password'), 'test-only+&=');
  assert.equal(calls[3].options.body, undefined);
});

test('domain clients return the backend DTOs and keep personal lobbies scoped by mode', async (t) => {
  const account = { id: 1, email: 'explorer@example.test', username: null };
  const lobby = { id: 8, title: 'Sample lobby', status: 'waiting', playerCount: 1, capacity: 2, isGameMaster: true };
  const summary = { ...account, username: 'explorer', role: 'USER' };
  const { auth, lobbies, admin, calls } = setup(t, [
    Response.json(account),
    Response.json([lobby]), Response.json([]), Response.json([summary]),
  ]);
  assert.deepEqual(await auth.currentAccount(), account);
  assert.deepEqual(await lobbies.list('city'), [lobby]);
  assert.deepEqual(await lobbies.list('museum'), []);
  assert.deepEqual(await admin.listAccounts(), [summary]);
  assert.deepEqual(calls.map((call) => call.url), [
    `${baseUrl}/api/auth/me`,
    `${baseUrl}/api/lobbies?mode=city`, `${baseUrl}/api/lobbies?mode=museum`,
    `${baseUrl}/api/admin/accounts`,
  ]);
  assert.ok(calls.every((call) => call.options.method === 'GET' && call.options.credentials === 'include'));
});

test('prepared-game clients use mode-filtered catalog and numeric detail endpoints', async (t) => {
  const game = {
    id: 9007199254740991,
    version: 2,
    mode: 'city',
    title: 'Prepared game',
    description: 'Backend description',
    demo: true,
    premium: true,
    settings: {
      durationMinutes: 30,
      playerCapacity: 2,
      threadCount: 2,
      locationsPerThread: [2, 1],
      maxActiveThreads: 1,
      optionalFollowUpsUnscored: true,
      teamCount: 1,
      playersPerTeam: 2,
    },
  };
  const { games, calls } = setup(t, [Response.json([game]), Response.json(game)]);
  assert.deepEqual(await games.list('city'), [game]);
  assert.deepEqual(await games.details(game.id), game);
  assert.deepEqual(calls.map((call) => call.url), [
    `${baseUrl}/api/games?mode=city`,
    `${baseUrl}/api/games/${game.id}`,
  ]);
});

test('lobby creation and joining send backend request fields with fresh CSRF tokens', async (t) => {
  const game = { id: 7, version: 3, mode: 'city', title: 'Prepared game' };
  const lobby = {
    id: 8,
    game,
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
  const { lobbies, calls } = setup(t, [
    csrf('create-csrf'), Response.json(lobby, { status: 201 }),
    csrf('join-csrf'), Response.json(lobby),
  ]);
  assert.deepEqual(await lobbies.create({ gameId: game.id, version: game.version, followUpsEnabled: true }), lobby);
  assert.deepEqual(await lobbies.join('AB12CD34'), lobby);
  assert.deepEqual(calls.map((call) => call.url), [
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies`,
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies/join`,
  ]);
  assert.equal(calls[1].options.headers.get('Content-Type'), 'application/json');
  assert.equal(calls[1].options.headers.get('X-CSRF-TOKEN'), 'create-csrf');
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    gameId: game.id,
    version: game.version,
    followUpsEnabled: true,
  });
  assert.equal(calls[3].options.headers.get('X-CSRF-TOKEN'), 'join-csrf');
  assert.deepEqual(JSON.parse(calls[3].options.body), { invitationToken: 'AB12CD34' });
});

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
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies/readiness`,
    `${baseUrl}/api/auth/csrf`, `${baseUrl}/api/lobbies/start`,
  ]);
  assert.equal(calls[2].options.method, 'PUT');
  assert.deepEqual(JSON.parse(calls[2].options.body), { lobbyId: 8, ready: true });
  assert.equal(calls[2].options.headers.get('X-CSRF-TOKEN'), 'ready-csrf');
  assert.equal(calls[4].options.method, 'POST');
  assert.equal(calls[4].options.headers.get('X-CSRF-TOKEN'), 'start-csrf');
  assert.equal(calls[4].options.headers.get('Content-Type'), 'application/json');
  assert.deepEqual(JSON.parse(calls[4].options.body), { lobbyId: 8 });
});

test('lobby write failures reject with the backend status instead of empty success data', async (t) => {
  const { lobbies, ApiError } = setup(t, [
    csrf('create-csrf'), Response.json({ detail: 'Internal server detail' }, { status: 500 }),
    csrf('join-csrf'), new Response(null, { status: 400 }),
    csrf('ready-csrf'), Response.json({
      code: 'READINESS_LOCKED', detail: 'Readiness cannot change after start',
    }, { status: 409 }),
    csrf('start-csrf'), new Response('Not JSON', { status: 409 }),
  ]);
  await assert.rejects(
    lobbies.create({ gameId: 7, version: 1, followUpsEnabled: true }),
    (error) => error instanceof ApiError && error.status === 500 && error.detail === undefined,
  );
  await assert.rejects(
    lobbies.join('INVALID9'),
    (error) => error instanceof ApiError && error.status === 400,
  );
  await assert.rejects(
    lobbies.setReadiness(8, true),
    (error) => error instanceof ApiError && error.status === 409
      && error.detail === 'Readiness cannot change after start'
      && error.message === 'Readiness cannot change after start',
  );
  await assert.rejects(
    lobbies.start(8),
    (error) => error instanceof ApiError && error.status === 409 && error.detail === undefined,
  );
});

test('failed CSRF acquisition prevents login and preserves the HTTP status', async (t) => {
  const { auth, ApiError, calls } = setup(t, [new Response(null, { status: 403 })]);
  await assert.rejects(auth.login('explorer@example.test', 'test-only-value'), (error) => error instanceof ApiError && error.status === 403);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${baseUrl}/api/auth/csrf`);
});

test('authentication and domain HTTP failures reject instead of returning empty results', async (t) => {
  const { auth, lobbies, admin, ApiError } = setup(t, [
    csrf('test-only-csrf'), new Response(null, { status: 401 }),
    new Response(null, { status: 403 }), new Response(null, { status: 500 }),
  ]);
  await assert.rejects(auth.login('explorer@example.test', 'test-only-value'), (error) => error instanceof ApiError && error.status === 401);
  await assert.rejects(admin.listAccounts(), (error) => error instanceof ApiError && error.status === 403);
  await assert.rejects(lobbies.list('city'), (error) => error instanceof ApiError && error.status === 500);
});

test('shared transport supports JSON writes and protects POST, PUT, PATCH and DELETE', async (t) => {
  const methods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  const responses = methods.flatMap((method) => [csrf(`test-only-${method}`), new Response(null, { status: 204 })]);
  const { client, calls } = setup(t, responses);
  const controller = new AbortController();
  for (const method of methods) {
    const response = await client.request('/api/test-resource', {
      method: method.toLowerCase(),
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': 'test-only-stale' },
      body: JSON.stringify({ title: 'Test resource' }),
      signal: controller.signal,
    });
    assert.equal(response.status, 204);
  }
  for (const [index, method] of methods.entries()) {
    const tokenRequest = calls[index * 2];
    const write = calls[index * 2 + 1];
    assert.equal(tokenRequest.options.signal, controller.signal);
    assert.equal(write.options.signal, controller.signal);
    assert.equal(write.options.method, method);
    assert.equal(write.options.credentials, 'include');
    assert.equal(write.options.headers.get('Content-Type'), 'application/json');
    assert.equal(write.options.headers.get('X-CSRF-TOKEN'), `test-only-${method}`);
    assert.deepEqual(JSON.parse(write.options.body), { title: 'Test resource' });
  }
});

test('transport and JSON parsing errors propagate to callers', async (t) => {
  const unavailable = new TypeError('Test network failure');
  const { auth, lobbies } = setup(t, [unavailable, new Response('not JSON', { status: 200 })]);
  await assert.rejects(auth.currentAccount(), (error) => error === unavailable);
  await assert.rejects(lobbies.list('city'), SyntaxError);
});

test('base URL validation still rejects missing, malformed and credential-bearing URLs', () => {
  const { HttpClient } = loadModule(path.join(root, 'src/api/client.ts'));
  assert.throws(() => new HttpClient(''), /Set EXPO_PUBLIC_API_BASE_URL/);
  for (const url of [
    'file:///tmp/test-api', 'https://example.test/?query=value',
    'https://example.test/#fragment', 'https://test-only-user@example.test',
  ]) {
    assert.throws(() => new HttpClient(url), /must be an HTTP\(S\) URL/);
  }
  assert.throws(() => new HttpClient('not a URL'));
});

test('protected 401 notifies with its request revision and preserves the rejected status', async (t) => {
  const notified = [];
  const { client, ApiError } = setup(t, [new Response(null, { status: 401 })], {
    capture: () => 12,
    notify: (revision) => notified.push(revision),
  });
  await assert.rejects(client.get('/api/lobbies'), (error) => error instanceof ApiError && error.status === 401);
  assert.deepEqual(notified, [12]);
});

test('login, CSRF, and non-401 failures do not notify', async (t) => {
  const notified = [];
  const { client } = setup(t, [
    csrf('login-csrf'), new Response(null, { status: 401 }),
    new Response(null, { status: 401 }),
    new Response(null, { status: 403 }),
  ], {
    capture: () => 2,
    notify: (revision) => notified.push(revision),
  });
  await assert.rejects(client.request('/api/auth/login', { method: 'POST' }));
  await assert.rejects(client.request('/api/auth/csrf'));
  await assert.rejects(client.get('/api/lobbies'));
  assert.deepEqual(notified, []);
});

test('a stale protected 401 cannot notify the newer session revision', async (t) => {
  let release;
  let revision = 5;
  const gate = new Promise((resolve) => { release = resolve; });
  const notified = [];
  t.mock.method(globalThis, 'fetch', async () => {
    await gate;
    return new Response(null, { status: 401 });
  });
  const { HttpClient } = loadModule(path.join(root, 'src/api/client.ts'));
  const client = new HttpClient(baseUrl, {
    capture: () => revision,
    notify: (captured) => {
      if (captured === revision) notified.push(captured);
    },
  });
  const request = client.get('/api/lobbies');
  revision += 1;
  release();
  await assert.rejects(request);
  assert.deepEqual(notified, []);
});

function sessionClientWithState() {
  const originalUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  process.env.EXPO_PUBLIC_API_BASE_URL = baseUrl;
  const state = {
    account: { id: 2, email: 'old@example.test', username: null },
    status: 'authenticated',
    revision: 3,
    setSession(account, status) {
      this.account = account;
      this.status = status;
      this.revision += 1;
    },
  };
  const gameSetup = { selectedGameId: 7 };
  const lobbyMode = { mode: 'museum', refreshVersion: 4 };
  try {
    const { getSessionClient } = loadModule(path.join(root, 'src/api/sessionClient.ts'), {
      '../stores/authStore': { useAuthStore: { getState: () => state } },
      '../stores/gameSetupStore': { useGameSetupStore: { setState: (value) => Object.assign(gameSetup, value) } },
      '../stores/lobbyModeStore': { useLobbyModeStore: { setState: (value) => Object.assign(lobbyMode, value) } },
    });
    return { client: getSessionClient(), state, gameSetup, lobbyMode, originalUrl };
  } finally {
    if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = originalUrl;
  }
}

test('domain 401 invalidates once and resets game and lobby state', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }));
  const { client, state, gameSetup, lobbyMode } = sessionClientWithState();
  await assert.rejects(client.get('/api/lobbies'));
  assert.equal(state.account, null);
  assert.equal(state.status, 'anonymous');
  assert.equal(state.revision, 4);
  assert.deepEqual(gameSetup, { selectedGameId: null });
  assert.deepEqual(lobbyMode, { mode: 'city', refreshVersion: 0 });
});

test('a domain 401 from an older revision preserves the newer account and selections', async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  t.mock.method(globalThis, 'fetch', async () => {
    await gate;
    return new Response(null, { status: 401 });
  });
  const { client, state, gameSetup, lobbyMode } = sessionClientWithState();
  const request = client.get('/api/lobbies');
  const account = { id: 42, email: 'new@example.test', username: null };
  state.setSession(account, 'authenticated');
  release();
  await assert.rejects(request);
  assert.equal(state.account, account);
  assert.equal(state.status, 'authenticated');
  assert.deepEqual(gameSetup, { selectedGameId: 7 });
  assert.deepEqual(lobbyMode, { mode: 'museum', refreshVersion: 4 });
});

test('lobby invitation, play session takeover, and ApiError code use backend contracts', async (t) => {
  const { PlaySessionsApi } = loadModule(path.join(root, 'src/api/playSessions.ts'));
  const invitation = { lobbyId: 8, invitationToken: 'INVITE-8' };
  const session = { id: 19, lobbyId: 8, status: 'playing' };
  const { client, lobbies, calls, ApiError } = setup(t, [
    Response.json(invitation),
    csrf('takeover-csrf'),
    Response.json(session),
    Response.json({ code: 'DEVICE_SUPERSEDED', detail: 'Superseded by another device' }, { status: 409 }),
  ]);
  const playSessions = new PlaySessionsApi(client);

  assert.deepEqual(await lobbies.invitation(8), invitation);
  assert.deepEqual(await playSessions.takeover(19), session);
  assert.deepEqual(calls.map(({ url }) => url), [
    `${baseUrl}/api/lobbies/8/invitation`,
    `${baseUrl}/api/auth/csrf`,
    `${baseUrl}/api/play-sessions/19/takeover`,
  ]);
  assert.equal(calls[2].options.method, 'POST');
  assert.equal(calls[2].options.headers.get('X-CSRF-TOKEN'), 'takeover-csrf');

  await assert.rejects(
    () => client.get('/api/play-sessions/19'),
    (error) => error instanceof ApiError
      && error.status === 409
      && error.code === 'DEVICE_SUPERSEDED'
      && error.detail === 'Superseded by another device',
  );
});

test('problem details surface 4xx details without code, preserve code, and ignore blank details', async (t) => {
  const { client, ApiError } = setup(t, [
    Response.json({ detail: 'Lobby is already full' }, { status: 409 }),
    Response.json({ code: 'INVALID_TOKEN', detail: '  Token expired  ' }, { status: 422 }),
    Response.json({ code: 'EMPTY_DETAIL', detail: '   ' }, { status: 400 }),
    Response.json({ detail: 'Internal server detail' }, { status: 500 }),
  ]);

  await assert.rejects(
    client.get('/api/lobbies/1'),
    (error) => error instanceof ApiError
      && error.status === 409
      && error.detail === 'Lobby is already full'
      && error.code === undefined,
  );
  await assert.rejects(
    client.get('/api/lobbies/2'),
    (error) => error instanceof ApiError
      && error.status === 422
      && error.detail === 'Token expired'
      && error.code === 'INVALID_TOKEN',
  );
  await assert.rejects(
    client.get('/api/lobbies/3'),
    (error) => error instanceof ApiError
      && error.status === 400
      && error.detail === undefined
      && error.code === 'EMPTY_DETAIL',
  );
  await assert.rejects(
    client.get('/api/lobbies/4'),
    (error) => error instanceof ApiError
      && error.status === 500
      && error.detail === undefined,
  );
});

test('formatApiError maps ApiError details, status fallbacks, and network failures', () => {
  const { ApiError } = loadModule(path.join(root, 'src/api/client.ts'));
  const { formatApiError } = loadModule(path.join(root, 'src/api/errors.ts'));
  const t = (key, options) => (options?.status !== undefined ? `${key}:${options.status}` : key);

  assert.equal(formatApiError(new ApiError(409, 'Readiness locked'), t), 'Readiness locked');
  assert.equal(formatApiError(new ApiError(500), t), 'api.requestFailed:500');
  assert.equal(formatApiError(new ApiError(400, '   '), t), 'api.requestFailed:400');
  assert.equal(formatApiError(new TypeError('Failed to fetch'), t), 'api.networkFailed');
});
