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
test('active lobby details can be refreshed, replaced, and cleared', () => {
  store.getState().setDetails(details);
  assert.deepEqual(store.getState().details, details);

  store.getState().setDetails({ ...details, everyoneReady: true });
  assert.equal(store.getState().details.everyoneReady, true);

  store.getState().setDetails({ ...details, id: 9, game: null });
  assert.equal(store.getState().details.id, 9);
  assert.equal(store.getState().details.game, null);

  store.getState().setDetails(null);
  assert.equal(store.getState().details, null);
});
