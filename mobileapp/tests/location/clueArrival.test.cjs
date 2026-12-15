const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...elements(tree.props.children)];
}

function makeTranslator() {
  return (key, values) => {
    if (key === 'location.ready') return `GPS signal ready (±${values.meters} m)`;
    return key;
  };
}

function loadClueScreen() {
  const module = loadModule(path.join(root, 'src/features/expedition/ClueScreen.tsx'), {
    'react-i18next': {
      useTranslation: () => ({ t: makeTranslator() }),
    },
  });
  return module.default;
}

const baseLocation = {
  id: 42,
  threadPosition: 1,
  position: 1,
  clue: 'Find the ancient theatre.',
  completed: false,
};

test('ClueScreen uses location.readyNoAccuracy when accuracy is null instead of 0 m', () => {
  const ClueScreen = loadClueScreen();
  const tree = elements(ClueScreen({
    location: baseLocation,
    totalLocations: 2,
    loading: false,
    gpsAccuracyMeters: null,
    gpsAcquiring: false,
    gpsUncertain: true,
    onRecalibrate: () => {},
    onVerifyArrival: () => {},
    onContinue: () => {},
  }));

  const texts = tree.filter((el) => el.type === 'Text').map((el) => el.props.children);
  assert.ok(texts.includes('location.readyNoAccuracy'));
  assert.ok(!texts.some((text) => typeof text === 'string' && text.includes('±0 m')));
  assert.ok(texts.includes('location.uncertain'));

  const recalibrateBtn = tree.find((el) => el.type?.name === 'Button' && el.props.label === 'location.recalibrate');
  assert.ok(recalibrateBtn);
});

test('ClueScreen shows uncertain-location state and routes recalibration without asserting arrival', () => {
  const ClueScreen = loadClueScreen();
  const events = [];
  const tree = elements(ClueScreen({
    location: baseLocation,
    totalLocations: 2,
    loading: false,
    gpsAccuracyMeters: 85,
    gpsAcquiring: false,
    gpsUncertain: true,
    onRecalibrate: () => events.push('recalibrate'),
    onVerifyArrival: () => events.push('verify'),
    onContinue: () => events.push('continue'),
  }));

  const texts = tree.filter((el) => el.type === 'Text').map((el) => el.props.children);
  assert.ok(texts.includes('GPS signal ready (±85 m)'));
  assert.ok(texts.includes('location.uncertain'));

  const recalibrateBtn = tree.find((el) => el.type?.name === 'Button' && el.props.label === 'location.recalibrate');
  assert.ok(recalibrateBtn);
  recalibrateBtn.props.onPress();
  assert.deepEqual(events, ['recalibrate']);
});

test('PlaySessionsApi.verifyArrival includes accuracyMeters and timestamp in POST payload', async () => {
  const requests = [];
  const { PlaySessionsApi } = loadModule(path.join(root, 'src/api/playSessions.ts'));
  const api = new PlaySessionsApi({
    request: async (url, init) => {
      requests.push({ url, method: init.method, body: JSON.parse(init.body) });
      return { json: async () => ({ id: 9 }) };
    },
  });

  await api.verifyArrival(9, 42, 37.9704, 23.7278, 12.5, 1_700_000_000_000);
  assert.deepEqual(requests, [{
    url: '/api/play-sessions/9/arrivals',
    method: 'POST',
    body: {
      locationId: 42,
      latitude: 37.9704,
      longitude: 23.7278,
      accuracyMeters: 12.5,
      timestamp: 1_700_000_000_000,
    },
  }]);
});

function loadClueRoute({ readingToFetch, currentLocation = null, errorCode = null, onVerifyCall }) {
  const stateValues = [
    {
      id: 9,
      status: 'active',
      threads: [{ position: 1, totalLocations: 2 }],
      locations: [baseLocation],
      followUps: [],
    },
    false,
    undefined,
  ];
  const setErrors = [];
  const setSessions = [];
  let stateIndex = 0;

  const { default: ClueRoute } = loadModule(path.join(root, 'app/play/clue.tsx'), {
    react: {
      useCallback: (fn) => fn,
      useMemo: (fn) => fn(),
      useState: (initial) => {
        const idx = stateIndex++;
        const value = idx < stateValues.length ? stateValues[idx] : initial;
        const setter = idx === 0
          ? (v) => setSessions.push(v)
          : idx === 2
            ? (v) => setErrors.push(v)
            : () => {};
        return [value, setter];
      },
    },
    'expo-router': {
      Redirect: 'Redirect',
      useFocusEffect: () => {},
      useLocalSearchParams: () => ({ sessionId: '9', locationId: '42' }),
      useRouter: () => ({ replace: () => {} }),
    },
    'react-i18next': {
      useTranslation: () => ({ t: makeTranslator() }),
    },
    '../../src/api/sessionClient': {
      getSessionClient: () => ({}),
    },
    '../../src/api/playSessions': {
      PlaySessionsApi: class {
        async verifyArrival(...args) {
          onVerifyCall?.(args);
          return {
            id: 9,
            status: 'active',
            threads: [{ position: 1, totalLocations: 2 }],
            locations: [{ ...baseLocation, completed: true }],
            followUps: [],
          };
        }
      },
    },
    '../../src/features/expedition/usePlaySessionController': {
      usePlaySessionController: () => ({
        api: {
          async verifyArrival(...args) {
            onVerifyCall?.(args);
            return {
              id: 9,
              status: 'active',
              threads: [{ position: 1, totalLocations: 2 }],
              locations: [{ ...baseLocation, completed: true }],
              followUps: [],
            };
          },
        },
        session: stateValues[0],
        setSession: (v) => setSessions.push(v),
        loading: false,
        setLoading: () => {},
        error: undefined,
        setError: (v) => setErrors.push(v),
        offline: false,
        superseded: false,
        countdown: { formatted: '10:00', expired: false },
        locked: false,
        handleFailure: () => {},
        markOnline: () => {},
        load: async () => {},
        takeover: async () => {},
      }),
    },
    '../../src/features/location/useLocation': {
      useForegroundLocation: () => ({
        status: 'ready',
        currentLocation,
        fetchCurrentPosition: async () => readingToFetch,
        openSettings: async () => {},
      }),
    },
    '../../src/stores/locationStore': {
      useLocationStore: {
        getState: () => ({ errorCode }),
      },
    },
  });

  const tree = elements(ClueRoute());
  const clueScreen = tree.find((el) => el.type?.name === 'ClueScreen');
  assert.ok(clueScreen);
  return { clueScreenProps: clueScreen.props, setErrors, setSessions };
}

test('play/clue rejects stale or inaccurate readings client-side and submits valid fresh readings', async () => {
  const verifyCalls = [];

  // Stale reading rejected without API call.
  const stale = loadClueRoute({
    readingToFetch: { latitude: 37.97, longitude: 23.72, accuracy: 10, timestamp: Date.now() - 30_000 },
    onVerifyCall: (args) => verifyCalls.push(args),
  });
  await stale.clueScreenProps.onVerifyArrival();
  assert.equal(verifyCalls.length, 0);
  assert.equal(stale.setErrors.at(-1), 'location.stale');

  // Missing-accuracy reading rejected without API call.
  const noAccuracy = loadClueRoute({
    readingToFetch: { latitude: 37.97, longitude: 23.72, accuracy: null, timestamp: Date.now() },
    onVerifyCall: (args) => verifyCalls.push(args),
  });
  await noAccuracy.clueScreenProps.onVerifyArrival();
  assert.equal(verifyCalls.length, 0);
  assert.equal(noAccuracy.setErrors.at(-1), 'location.uncertain');

  // Recalibration fetches fresh fix without calling verifyArrival.
  const recalibrate = loadClueRoute({
    currentLocation: { latitude: 37.97, longitude: 23.72, accuracy: 80, timestamp: Date.now() },
    readingToFetch: { latitude: 37.97, longitude: 23.72, accuracy: 12, timestamp: Date.now() },
    onVerifyCall: (args) => verifyCalls.push(args),
  });
  assert.equal(recalibrate.clueScreenProps.gpsUncertain, true);
  await recalibrate.clueScreenProps.onRecalibrate();
  assert.equal(verifyCalls.length, 0);

  // Valid fresh reading submits coordinates, accuracyMeters, and timestamp.
  const now = Date.now();
  const valid = loadClueRoute({
    currentLocation: { latitude: 37.9704, longitude: 23.7278, accuracy: 11, timestamp: now },
    readingToFetch: { latitude: 37.9704, longitude: 23.7278, accuracy: 11, timestamp: now },
    onVerifyCall: (args) => verifyCalls.push(args),
  });
  assert.equal(valid.clueScreenProps.gpsUncertain, false);
  await valid.clueScreenProps.onVerifyArrival();
  assert.deepEqual(verifyCalls, [[9, 42, 37.9704, 23.7278, 11, now]]);
  assert.equal(valid.setSessions.length, 1);
});
