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
