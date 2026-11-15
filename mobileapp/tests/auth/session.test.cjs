const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

class ApiError extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

function setup({ account = null, status = 'anonymous', auth = {}, client = {} } = {}) {
  const state = { account, status, revision: 0 };
  const gameSetup = { selectedGameId: 7 };
  const lobbyMode = { mode: 'museum', refreshVersion: 4 };
  const store = {
    getState: () => ({
      ...state,
      setSession: (value, nextStatus) => Object.assign(state, {
        account: value, status: nextStatus, revision: state.revision + 1,
      }),
    }),
  };
  const session = loadModule(path.join(root, 'src/features/auth/session.ts'), {
    '../../stores/authStore': { useAuthStore: store },
    '../../stores/gameSetupStore': { useGameSetupStore: { setState: (value) => Object.assign(gameSetup, value) } },
    '../../stores/lobbyModeStore': { useLobbyModeStore: { setState: (value) => Object.assign(lobbyMode, value) } },
    '../../api/sessionClient': { getSessionClient: () => typeof client === 'function' ? client() : client },
    '../../api/auth': {
      AuthApi: class {
        login(...args) { return auth.login?.(...args); }
        currentAccount(...args) { return auth.currentAccount?.(...args); }
        logout(...args) { return auth.logout?.(...args); }
      },
    },
    '../../api/client': { ApiError },
  });
  return { ...session, state, gameSetup, lobbyMode };
}

test('successful sign-in trims email, preserves password, and loads the backend account', async () => {
  const calls = [];
  const account = { id: 1, email: 'explorer@example.test', username: null };
  const { signIn, state } = setup({
    status: 'anonymous',
    auth: {
      login: async (...args) => { calls.push(['login', ...args]); },
      currentAccount: async () => { calls.push(['currentAccount']); return account; },
    },
  });
  await signIn(' explorer@example.test ', ' test-only-value ');
  assert.deepEqual(calls, [
    ['login', 'explorer@example.test', ' test-only-value '],
    ['currentAccount'],
  ]);
  assert.equal(state.account, account);
  assert.equal(state.status, 'authenticated');
});

test('failed logout preserves the account and lobby state', async () => {
  const account = { id: 1, email: 'explorer@example.test', username: null };
  const { signOut, state, gameSetup, lobbyMode } = setup({
    account, status: 'authenticated',
    auth: { logout: async () => { throw new ApiError(500); } },
  });
  await assert.rejects(signOut(), (error) => error.status === 500);
  assert.equal(state.account, account);
  assert.equal(state.status, 'authenticated');
  assert.deepEqual(gameSetup, { selectedGameId: 7 });
  assert.deepEqual(lobbyMode, { mode: 'museum', refreshVersion: 4 });
});

test('expired logout clears the account and resets game and lobby state', async () => {
  const account = { id: 1, email: 'explorer@example.test', username: null };
  const { signOut, state, gameSetup, lobbyMode } = setup({
    account, status: 'authenticated',
    auth: { logout: async () => { throw new ApiError(401); } },
  });
  await assert.rejects(signOut(), (error) => error.status === 401);
  assert.equal(state.account, null);
  assert.equal(state.status, 'anonymous');
  assert.deepEqual(gameSetup, { selectedGameId: null });
  assert.deepEqual(lobbyMode, { mode: 'city', refreshVersion: 0 });
});

test('a stale sign-in cannot retrieve or restore an account after logout', async () => {
  let resolveLogin;
  let identityRequests = 0;
  const { signIn, signOut, state } = setup({
    auth: {
      login: () => new Promise((resolve) => { resolveLogin = resolve; }),
      currentAccount: async () => { identityRequests += 1; return { id: 1, email: 'explorer@example.test', username: null }; },
      logout: async () => {},
    },
  });
  const signingIn = signIn('explorer@example.test', 'test-only-value');
  await signOut();
  resolveLogin();
  await signingIn;
  assert.equal(identityRequests, 0);
  assert.equal(state.account, null);
  assert.equal(state.status, 'anonymous');
});

test('a stale logout cannot clear the account established by a newer sign-in', async () => {
  let resolveLogout;
  const account = { id: 3, email: 'new@example.test', username: null };
  const { signIn, signOut, state } = setup({
    account: { id: 2, email: 'old@example.test', username: null },
    status: 'authenticated',
    auth: {
      login: async () => {},
      currentAccount: async () => account,
      logout: () => new Promise((resolve) => { resolveLogout = resolve; }),
    },
  });
  const signingOut = signOut();
  await signIn('new@example.test', 'test-only-value');
  resolveLogout();
  await signingOut;
  assert.equal(state.account, account);
  assert.equal(state.status, 'authenticated');
});

test('missing API configuration rejects sign-in and sign-out without clearing the account', async () => {
  const account = { id: 1, email: 'explorer@example.test', username: null };
  const { signIn, signOut, state } = setup({
    account, status: 'authenticated',
    client: () => { throw new Error('Set EXPO_PUBLIC_API_BASE_URL'); },
  });
  await assert.rejects(signIn('explorer@example.test', 'test-only-value'));
  await assert.rejects(signOut());
  assert.equal(state.account, account);
  assert.equal(state.status, 'authenticated');
});
