const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function createMockStorage(initial = {}) {
  const entries = new Map(Object.entries(initial));
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: (key) => entries.delete(key),
    entries,
  };
}

function loadStoreWithStorage(localStorage) {
  const previous = globalThis.localStorage;
  if (localStorage === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = localStorage;
  try {
    return loadModule(path.join(root, 'src/stores/lobbyModeStore.ts'));
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
}

test('lobbyModeStore persists selected mode across store restarts without persisting refreshVersion', () => {
  const storage = createMockStorage();
  const first = loadStoreWithStorage(storage);

  assert.equal(first.useLobbyModeStore.getState().mode, 'city');
  assert.equal(first.useLobbyModeStore.getState().refreshVersion, 0);

  first.useLobbyModeStore.getState().setMode('museum');
  first.useLobbyModeStore.getState().refreshLobbies();

  const persisted = JSON.parse(storage.getItem(first.LOBBY_MODE_STORAGE_KEY));
  assert.deepEqual(persisted.state, { mode: 'museum' });

  const restarted = loadStoreWithStorage(storage);
  assert.equal(restarted.useLobbyModeStore.getState().mode, 'museum');
  assert.equal(restarted.useLobbyModeStore.getState().refreshVersion, 0);
});

test('lobbyModeStore falls back to city when persisted mode is invalid or storage throws', () => {
  const storage = createMockStorage({
    'athens-exploration.lobby-mode': JSON.stringify({ state: { mode: 'invalid-mode' }, version: 0 }),
  });
  const storeModule = loadStoreWithStorage(storage);
  assert.equal(storeModule.useLobbyModeStore.getState().mode, 'city');

  const throwingStorage = {
    getItem: () => { throw new Error('storage blocked'); },
    setItem: () => { throw new Error('storage blocked'); },
    removeItem: () => { throw new Error('storage blocked'); },
  };
  const fallbackStore = loadStoreWithStorage(throwingStorage);
  assert.equal(fallbackStore.useLobbyModeStore.getState().mode, 'city');
  fallbackStore.useLobbyModeStore.getState().setMode('museum');
  assert.equal(fallbackStore.useLobbyModeStore.getState().mode, 'museum');
});

test('lobbyModeStore works without localStorage', () => {
  const storeModule = loadStoreWithStorage(undefined);
  assert.equal(storeModule.useLobbyModeStore.getState().mode, 'city');
  storeModule.useLobbyModeStore.getState().setMode('museum');
  assert.equal(storeModule.useLobbyModeStore.getState().mode, 'museum');
  assert.equal(storeModule.parseLobbyMode('city'), 'city');
  assert.equal(storeModule.parseLobbyMode('museum'), 'museum');
  assert.equal(storeModule.parseLobbyMode('other'), undefined);
});
