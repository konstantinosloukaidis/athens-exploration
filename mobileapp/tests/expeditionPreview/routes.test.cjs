const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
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
    simulateArrival(id) {
      if (!state.completedLocationIds.includes(id)) state.completedLocationIds.push(id);
    },
    answerFollowUp(id, index) {
      if (state.followUpAnswers[id] === undefined) state.followUpAnswers[id] = index;
    },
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

function loadRoute(name, { preview = createStore(), params = {}, useStore = preview.useStore } = {}) {
  const screens = {
    '../../src/features/expeditionPreview/ExpeditionPartyLobbyScreen': 'ExpeditionPartyLobbyScreen',
    '../../src/features/expeditionPreview/ThreadSelectionOverviewScreen': 'ThreadSelectionOverviewScreen',
    '../../src/features/expeditionPreview/ThreadDetailScreen': 'ThreadDetailScreen',
    '../../src/features/expeditionPreview/OptionalFollowUpsScreen': 'OptionalFollowUpsScreen',
    '../../src/features/expeditionPreview/AllLocationsCompletedScreen': 'AllLocationsCompletedScreen',
  };
  const route = loadModule(path.join(root, name), {
    'expo-router': {
      Redirect: 'Redirect',
      useRouter: () => preview.router,
      useLocalSearchParams: () => params,
    },
    '../../src/stores/expeditionPreviewStore': { useExpeditionPreviewStore: useStore },
    ...Object.fromEntries(Object.entries(screens).map(([key, value]) => [key, { __esModule: true, default: value, [value]: value }])),
  }).default;
  return { element: route(), ...preview };
}

test('lobby requires both explorers ready before starting the local journey', () => {
  const preview = createStore();
  const { element, state, navigation } = loadRoute('app/preview/lobby.tsx', { preview });
  assert.equal(element.type, 'ExpeditionPartyLobbyScreen');
  element.props.onStart();
  assert.equal(state.started, false);
  assert.deepEqual(navigation, []);

  element.props.onSetSelfReady(true);
  element.props.onSimulatePartnerReady();
  const readyElement = loadRoute('app/preview/lobby.tsx', { preview }).element;
  readyElement.props.onStart();
  assert.equal(state.started, true);
  assert.deepEqual(navigation, [{ method: 'replace', href: '/preview/threads' }]);
});

test('lobby route redirects away from stale start controls after start or finish', () => {
  const started = loadRoute('app/preview/lobby.tsx', { preview: createStore({ started: true }) }).element;
  assert.equal(started.type, 'Redirect');
  assert.equal(started.props.href, '/preview/threads');

  const finished = loadRoute('app/preview/lobby.tsx', { preview: createStore({ finished: true }) }).element;
  assert.equal(finished.type, 'Redirect');
  assert.equal(finished.props.href, '/lobbies');
});

test('thread overview changes active thread and opens its current clue', () => {
  const preview = createStore({ started: true });
  let route = loadRoute('app/preview/threads.tsx', { preview });
  const { state, navigation } = route;
  const { element } = route;
  assert.equal(element.type, 'ThreadSelectionOverviewScreen');
  element.props.onSelectThread('thread-b');
  assert.equal(state.activeThreadId, 'thread-b');
  route = loadRoute('app/preview/threads.tsx', { preview });
  route.element.props.onContinue();
  assert.deepEqual(navigation, [{ method: 'replace', href: '/preview/clue?locationId=b-location-1' }]);
});

test('clue keeps selected location visible after arrival and routes from continue only', () => {
  const preview = createStore({ started: true });
  let route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'a-location-1' } }).element;
  assert.equal(route.type, 'ThreadDetailScreen');
  assert.equal(route.props.location.id, 'a-location-1');
  assert.equal(route.props.completed, false);
  route.props.onSimulateArrival();
  assert.deepEqual(preview.navigation, []);

  route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'a-location-1' } }).element;
  assert.equal(route.props.completed, true);
  route.props.onBack();
  assert.deepEqual(preview.navigation, [{ method: 'replace', href: '/preview/follow-ups?followUpId=follow-up-a1' }]);
});

test('clue continue routes to threads after answered follow-up and to finish on final location', () => {
  const preview = createStore({
    started: true,
    completedLocationIds: ['a-location-1'],
    followUpAnswers: { 'follow-up-a1': 0 },
  });
  let route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'a-location-2' } }).element;
  route.props.onSimulateArrival();
  route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'a-location-2' } }).element;
  route.props.onBack();
  assert.deepEqual(preview.navigation, [{ method: 'replace', href: '/preview/threads' }]);

  preview.state.activeThreadId = 'thread-b';
  preview.navigation.length = 0;
  route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'b-location-1' } }).element;
  route.props.onSimulateArrival();
  route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'b-location-1' } }).element;
  route.props.onBack();
  assert.deepEqual(preview.navigation, [{ method: 'replace', href: '/preview/finish' }]);
});

test('clue rejects future location params', () => {
  const preview = createStore({ started: true, completedLocationIds: ['a-location-1'] });
  const route = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'a-location-2' } }).element;
  assert.equal(route.type, 'ThreadDetailScreen');
  assert.equal(route.props.location.id, 'a-location-2');

  const invalid = loadRoute('app/preview/clue.tsx', { preview, params: { locationId: 'b-location-1' } }).element;
  assert.equal(invalid.type, 'Redirect');
  assert.equal(invalid.props.href, '/preview/threads');
});

test('follow-up keeps answered question visible for feedback and routes only from continue', () => {
  const preview = createStore({
    started: true,
    completedLocationIds: ['a-location-1'],
  });
  let route = loadRoute('app/preview/follow-ups.tsx', { preview, params: { followUpId: 'follow-up-a1' } }).element;
  assert.equal(route.type, 'OptionalFollowUpsScreen');
  assert.equal(route.props.answered, false);
  route.props.onSelectOption(0);
  assert.deepEqual(preview.navigation, []);

  route = loadRoute('app/preview/follow-ups.tsx', { preview, params: { followUpId: 'follow-up-a1' } }).element;
  assert.equal(route.props.answered, true);
  route.props.onSkip();
  assert.deepEqual(preview.navigation, []);
  route.props.onContinueLocationPlay();
  assert.deepEqual(preview.navigation, [{ method: 'replace', href: '/preview/threads' }]);
});

test('follow-up skip routes to finish only before answering when all locations are complete', () => {
  const preview = createStore({
    started: true,
    completedLocationIds: ['a-location-1', 'a-location-2', 'b-location-1'],
  });
  const route = loadRoute('app/preview/follow-ups.tsx', { preview }).element;
  route.props.onSkip();
  assert.deepEqual(preview.navigation, [{ method: 'replace', href: '/preview/finish' }]);
});

test('finish permits reopening an unanswered follow-up and finishes only on explicit action', () => {
  const preview = createStore({
    started: true,
    completedLocationIds: ['a-location-1', 'a-location-2', 'b-location-1'],
  });
  const { element, state, navigation } = loadRoute('app/preview/finish.tsx', { preview });
  assert.equal(element.type, 'AllLocationsCompletedScreen');
  assert.equal(state.finished, false);
  element.props.onOpenFollowUps();
  assert.deepEqual(navigation, [{ method: 'replace', href: '/preview/follow-ups' }]);
  element.props.onFinish();
  assert.equal(state.finished, true);
  assert.deepEqual(navigation[1], { method: 'replace', href: '/lobbies' });
});

test('route integration uses real preview store rules for ready gating, arrival order, and single follow-up answer', () => {
  const { useExpeditionPreviewStore } = loadModule(path.join(root, 'src/stores/expeditionPreviewStore.ts'));
  useExpeditionPreviewStore.getState().reset();
  const preview = createStore();
  const useRealStore = (selector) => selector ? selector(useExpeditionPreviewStore.getState()) : useExpeditionPreviewStore.getState();
  useRealStore.getState = useExpeditionPreviewStore.getState;

  const lobby = loadRoute('app/preview/lobby.tsx', { preview, useStore: useRealStore }).element;
  lobby.props.onStart();
  assert.equal(useExpeditionPreviewStore.getState().started, false);
  lobby.props.onSetSelfReady(true);
  lobby.props.onSimulatePartnerReady();
  lobby.props.onStart();
  assert.equal(useExpeditionPreviewStore.getState().started, true);

  const clue = loadRoute('app/preview/clue.tsx', {
    preview,
    useStore: useRealStore,
    params: { locationId: 'a-location-1' },
  }).element;
  clue.props.onSimulateArrival();
  clue.props.onSimulateArrival();
  assert.equal(useExpeditionPreviewStore.getState().completedLocationIds.join(','), 'a-location-1');

  const followUp = loadRoute('app/preview/follow-ups.tsx', {
    preview,
    useStore: useRealStore,
    params: { followUpId: 'follow-up-a1' },
  }).element;
  followUp.props.onSelectOption(2);
  followUp.props.onSelectOption(0);
  assert.equal(useExpeditionPreviewStore.getState().followUpAnswers['follow-up-a1'], 2);
  useExpeditionPreviewStore.getState().reset();
});

test('preview route containers do not use APIs, location, or persistence', () => {
  for (const route of ['lobby', 'threads', 'clue', 'follow-ups', 'finish']) {
    const source = fs.readFileSync(path.join(root, `app/preview/${route}.tsx`), 'utf8');
    assert.doesNotMatch(source, /src\/api|fetch\s*\(|geolocation|AsyncStorage/);
  }
});
