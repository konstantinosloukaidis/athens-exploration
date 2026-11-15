const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const { useExpeditionPreviewStore: store } = loadModule(
  path.join(root, 'src/stores/expeditionPreviewStore.ts'),
);

test('start waits for both explorers to ready', () => {
  store.getState().reset();
  store.getState().start();
  assert.equal(store.getState().started, false);

  store.getState().setSelfReady(true);
  store.getState().start();
  assert.equal(store.getState().started, false);

  store.getState().simulatePartnerReady();
  store.getState().start();
  assert.equal(store.getState().started, true);
});

test('thread switching retains location progress and activates only one thread', () => {
  store.getState().reset();
  store.getState().setSelfReady(true);
  store.getState().simulatePartnerReady();
  store.getState().start();
  store.getState().simulateArrival('a-location-1');
  store.getState().selectThread('thread-b');

  assert.equal(store.getState().activeThreadId, 'thread-b');
  assert.deepEqual(Array.from(store.getState().completedLocationIds), ['a-location-1']);

  store.getState().selectThread('thread-a');
  assert.equal(store.getState().activeThreadId, 'thread-a');
  assert.deepEqual(Array.from(store.getState().completedLocationIds), ['a-location-1']);
});

test('arrival cannot complete a future or inactive location', () => {
  store.getState().reset();
  store.getState().setSelfReady(true);
  store.getState().simulatePartnerReady();
  store.getState().start();
  store.getState().simulateArrival('a-location-2');
  assert.deepEqual(Array.from(store.getState().completedLocationIds), []);

  store.getState().selectThread('thread-b');
  store.getState().simulateArrival('a-location-1');
  assert.deepEqual(Array.from(store.getState().completedLocationIds), []);
});

test('answering an unlocked follow-up does not advance location progress', () => {
  store.getState().reset();
  store.getState().setSelfReady(true);
  store.getState().simulatePartnerReady();
  store.getState().start();
  store.getState().simulateArrival('a-location-1');
  const completedBeforeAnswer = [...store.getState().completedLocationIds];

  store.getState().answerFollowUp('follow-up-a1', 0);

  assert.deepEqual(Array.from(store.getState().completedLocationIds), completedBeforeAnswer);
  assert.equal(store.getState().followUpAnswers['follow-up-a1'], 0);
});

test('finish remains explicit and requires all three locations', () => {
  store.getState().reset();
  store.getState().setSelfReady(true);
  store.getState().simulatePartnerReady();
  store.getState().start();
  store.getState().simulateArrival('a-location-1');
  store.getState().finish();
  assert.equal(store.getState().finished, false);

  store.getState().simulateArrival('a-location-2');
  store.getState().selectThread('thread-b');
  store.getState().simulateArrival('b-location-1');
  assert.equal(store.getState().finished, false);
  store.getState().finish();
  assert.equal(store.getState().finished, true);
});
