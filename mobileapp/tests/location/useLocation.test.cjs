const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

test('useForegroundLocation starts and stops watching based on watch option and exposes actions', async () => {
  const calls = [];
  const cleanups = [];
  const fakeReading = { latitude: 37.9715, longitude: 23.7257, accuracy: 9, timestamp: 1_700_000_000_000 };

  const storeState = {
    status: 'watching',
    permission: 'granted',
    servicesEnabled: true,
    currentLocation: fakeReading,
    errorCode: null,
    fetchCurrentPosition: async () => {
      calls.push('fetchCurrentPosition');
      return fakeReading;
    },
    startWatching: async () => {
      calls.push('startWatching');
    },
    stopWatching: () => {
      calls.push('stopWatching');
    },
    refreshStatus: async () => {
      calls.push('refreshStatus');
    },
  };

  const { useForegroundLocation } = loadModule(path.join(root, 'src/features/location/useLocation.ts'), {
    react: {
      useEffect: (fn) => {
        const cleanup = fn();
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      },
    },
    '../../stores/locationStore': {
      useLocationStore: (selector) => selector(storeState),
    },
    './locationService': {
      locationService: {
        openSettings: async () => { calls.push('openSettings'); },
      },
    },
  });

  const inactive = useForegroundLocation({ watch: false });
  assert.deepEqual(calls, []);
  assert.equal(inactive.status, 'watching');

  const active = useForegroundLocation({ watch: true });
  assert.deepEqual(calls, ['startWatching']);
  assert.equal(active.currentLocation, fakeReading);

  await active.fetchCurrentPosition();
  await active.refreshStatus();
  await active.openSettings();
  cleanups.forEach((fn) => fn());

  assert.deepEqual(calls, [
    'startWatching',
    'fetchCurrentPosition',
    'refreshStatus',
    'openSettings',
    'stopWatching',
  ]);
});
