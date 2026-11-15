const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function createStore(overrides = {}) {
  const navigation = [];
  const state = {
    selfReady: false,
    partnerReady: false,
    started: false,
    activeThreadId: 'thread-a',
    completedLocationIds: [],
    followUpAnswers: {},
    finished: false,
    setSelfReady(ready) { state.selfReady = ready; },
    simulatePartnerReady() { state.partnerReady = true; },
    start() {
      if (state.selfReady && state.partnerReady) state.started = true;
    },
    selectThread(id) { state.activeThreadId = id; },
    simulateArrival(id) { state.completedLocationIds.push(id); },
    answerFollowUp(id, index) { state.followUpAnswers[id] = index; },
    finish() { state.finished = true; },
    reset() {},
    ...overrides,
  };
  const useStore = (selector) => selector ? selector(state) : state;
  useStore.getState = () => state;
  const router = {
    push: (href) => navigation.push({ method: 'push', href }),
    replace: (href) => navigation.push({ method: 'replace', href }),
  };
  return { state, useStore, router, navigation };
}

function loadRoute(name, preview = createStore()) {
  const screens = {
    '../../src/features/expeditionPreview/ExpeditionPartyLobbyScreen': 'ExpeditionPartyLobbyScreen',
    '../../src/features/expeditionPreview/ThreadSelectionOverviewScreen': 'ThreadSelectionOverviewScreen',
    '../../src/features/expeditionPreview/ThreadDetailScreen': 'ThreadDetailScreen',
    '../../src/features/expeditionPreview/OptionalFollowUpsScreen': 'OptionalFollowUpsScreen',
    '../../src/features/expeditionPreview/AllLocationsCompletedScreen': 'AllLocationsCompletedScreen',
  };
  const route = loadModule(path.join(root, name), {
    'expo-router': { Redirect: 'Redirect', useRouter: () => preview.router },
    '../../src/stores/expeditionPreviewStore': { useExpeditionPreviewStore: preview.useStore },
    ...Object.fromEntries(Object.entries(screens).map(([key, value]) => [key, { __esModule: true, default: value, [value]: value }])),
  }).default;
  return { element: route(), ...preview };
}

test('lobby requires both explorers ready before starting the local journey', () => {
  const preview = createStore();
  const { element, state, navigation } = loadRoute('app/preview/lobby.tsx', preview);
  assert.equal(element.type, 'ExpeditionPartyLobbyScreen');
  element.props.onStart();
  assert.equal(state.started, false);
  assert.deepEqual(navigation, []);

  element.props.onSetSelfReady(true);
  element.props.onSimulatePartnerReady();
  const readyElement = loadRoute('app/preview/lobby.tsx', preview).element;
  readyElement.props.onStart();
  assert.equal(state.started, true);
  assert.deepEqual(navigation, [{ method: 'push', href: '/preview/threads' }]);
});

test('thread overview changes active thread and opens its current clue', () => {
  const preview = createStore({ started: true });
  const { element, state, navigation } = loadRoute('app/preview/threads.tsx', preview);
  assert.equal(element.type, 'ThreadSelectionOverviewScreen');
  element.props.onSelectThread('thread-b');
  assert.equal(state.activeThreadId, 'thread-b');
  element.props.onContinue();
  assert.deepEqual(navigation, [{ method: 'push', href: '/preview/clue' }]);
});

test('clue arrival routes to an unlocked follow-up, and subsequent locations route to finish', () => {
  const preview = createStore({ started: true });
  let route = loadRoute('app/preview/clue.tsx', preview).element;
  assert.equal(route.type, 'ThreadDetailScreen');
  assert.equal(route.props.location.id, 'a-location-1');
  route.props.onSimulateArrival();
  assert.deepEqual(preview.navigation, [{ method: 'push', href: '/preview/follow-ups' }]);

  preview.navigation.length = 0;
  preview.state.followUpAnswers['follow-up-a1'] = 1;
  route = loadRoute('app/preview/clue.tsx', preview).element;
  route.props.onSimulateArrival();
  assert.deepEqual(preview.navigation, [{ method: 'push', href: '/preview/threads' }]);

  preview.state.activeThreadId = 'thread-b';
  preview.navigation.length = 0;
  route = loadRoute('app/preview/clue.tsx', preview).element;
  route.props.onSimulateArrival();
  assert.deepEqual(preview.navigation, [{ method: 'push', href: '/preview/finish' }]);
});

test('clue back before arrival never opens a follow-up', () => {
  const preview = createStore({ started: true });
  const route = loadRoute('app/preview/clue.tsx', preview).element;
  route.props.onBack();
  assert.deepEqual(preview.navigation, [{ method: 'push', href: '/preview/threads' }]);
  assert.deepEqual(preview.state.completedLocationIds, []);
});

test('follow-up answer and skip return to overview until all locations are complete', () => {
  const answeredPreview = createStore({
    started: true,
    completedLocationIds: ['a-location-1'],
  });
  let route = loadRoute('app/preview/follow-ups.tsx', answeredPreview).element;
  assert.equal(route.type, 'OptionalFollowUpsScreen');
  route.props.onSelectOption(0);
  assert.deepEqual(answeredPreview.navigation, [{ method: 'push', href: '/preview/threads' }]);

  const skippedPreview = createStore({
    started: true,
    completedLocationIds: ['a-location-1', 'a-location-2', 'b-location-1'],
  });
  route = loadRoute('app/preview/follow-ups.tsx', skippedPreview).element;
  route.props.onSkip();
  assert.deepEqual(skippedPreview.navigation, [{ method: 'push', href: '/preview/finish' }]);
});

test('finish permits reopening an unanswered follow-up and finishes only on explicit action', () => {
  const preview = createStore({
    started: true,
    completedLocationIds: ['a-location-1', 'a-location-2', 'b-location-1'],
  });
  const { element, state, navigation } = loadRoute('app/preview/finish.tsx', preview);
  assert.equal(element.type, 'AllLocationsCompletedScreen');
  assert.equal(state.finished, false);
  element.props.onOpenFollowUps();
  assert.deepEqual(navigation, [{ method: 'push', href: '/preview/follow-ups' }]);
  element.props.onFinish();
  assert.equal(state.finished, true);
  assert.deepEqual(navigation[1], { method: 'replace', href: '/lobbies' });
});

test('preview route containers do not use APIs, location, or persistence', () => {
  for (const route of ['lobby', 'threads', 'clue', 'follow-ups', 'finish']) {
    const source = fs.readFileSync(path.join(root, `app/preview/${route}.tsx`), 'utf8');
    assert.doesNotMatch(source, /src\/api|fetch\s*\(|geolocation|AsyncStorage/);
  }
});
