const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const baseUrl = 'https://example.test';
const csrf = (token) => Response.json({ token, headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' });

function setup(t, responses) {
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
  const { AdminApi } = loadModule(path.join(root, 'src/api/admin.ts'));
  const client = new HttpClient(`${baseUrl}///`);
  return { client, auth: new AuthApi(client), lobbies: new LobbiesApi(client), admin: new AdminApi(client), ApiError, calls };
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
  const account = { id: 'account-id', email: 'explorer@example.test' };
  const lobby = { id: 'lobby-id', title: 'Sample lobby', status: 'waiting', playerCount: 1, capacity: 2, isGameMaster: true };
  const summary = { ...account, role: 'USER' };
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
