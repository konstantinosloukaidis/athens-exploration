const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const { catalogReducer } = loadModule(path.resolve(__dirname, '../../src/features/games/catalogState.ts'));
const snapshot = (state) => JSON.parse(JSON.stringify(state));

test('toggling details preserves other expanded cards without mutating state', () => {
  const initial = ['plaka'];
  const expanded = catalogReducer(initial, { type: 'toggle', id: 'acropolis' });
  assert.deepEqual(snapshot(expanded), ['plaka', 'acropolis']);
  const collapsed = catalogReducer(expanded, { type: 'toggle', id: 'acropolis' });
  assert.deepEqual(snapshot(collapsed), initial);
  assert.deepEqual(initial, ['plaka']);
});

test('expanding the selected game preserves other expanded cards', () => {
  const expanded = catalogReducer(['plaka'], { type: 'expand', id: 'agora' });
  assert.deepEqual(snapshot(expanded), ['plaka', 'agora']);
});

test('expanding an already expanded game does not duplicate entries', () => {
  const state = ['plaka', 'acropolis'];
  const expanded = catalogReducer(state, { type: 'expand', id: 'acropolis' });
  assert.deepEqual(snapshot(expanded), ['plaka', 'acropolis']);
});
