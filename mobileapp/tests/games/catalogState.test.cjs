const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const { catalogReducer } = loadModule(path.resolve(__dirname, '../../src/features/games/catalogState.ts'));
const snapshot = (state) => JSON.parse(JSON.stringify(state));

test('toggling details does not change selection or other expanded cards', () => {
  const initial = { selectedId: 'plaka', expandedIds: ['plaka'] };
  const expanded = catalogReducer(initial, { type: 'toggle', id: 'acropolis' });
  assert.deepEqual(snapshot(expanded), { selectedId: 'plaka', expandedIds: ['plaka', 'acropolis'] });
  const collapsed = catalogReducer(expanded, { type: 'toggle', id: 'acropolis' });
  assert.deepEqual(snapshot(collapsed), initial);
  assert.deepEqual(initial.expandedIds, ['plaka']);
});

test('selecting a collapsed game replaces the selection and expands it', () => {
  const selected = catalogReducer({ selectedId: 'plaka', expandedIds: ['plaka'] }, { type: 'select', id: 'agora' });
  assert.deepEqual(snapshot(selected), { selectedId: 'agora', expandedIds: ['plaka', 'agora'] });
});

test('selecting an expanded game does not duplicate expansion entries', () => {
  const state = { selectedId: 'plaka', expandedIds: ['plaka', 'acropolis'] };
  const selected = catalogReducer(state, { type: 'select', id: 'acropolis' });
  assert.deepEqual(snapshot(selected), { selectedId: 'acropolis', expandedIds: ['plaka', 'acropolis'] });
});
