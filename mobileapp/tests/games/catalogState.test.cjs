const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const { catalogReducer } = loadModule(path.resolve(__dirname, '../../src/features/games/catalogState.ts'));
const snapshot = (state) => JSON.parse(JSON.stringify(state));

test('toggling details preserves other expanded cards without mutating state', () => {
  const initial = [2];
  const expanded = catalogReducer(initial, { type: 'toggle', id: 1 });
  assert.deepEqual(snapshot(expanded), [2, 1]);
  const collapsed = catalogReducer(expanded, { type: 'toggle', id: 1 });
  assert.deepEqual(snapshot(collapsed), initial);
  assert.deepEqual(initial, [2]);
});

test('expanding the selected game preserves other expanded cards', () => {
  const expanded = catalogReducer([2], { type: 'expand', id: 3 });
  assert.deepEqual(snapshot(expanded), [2, 3]);
});

test('expanding an already expanded game does not duplicate entries', () => {
  const state = [2, 1];
  const expanded = catalogReducer(state, { type: 'expand', id: 1 });
  assert.deepEqual(snapshot(expanded), [2, 1]);
});
