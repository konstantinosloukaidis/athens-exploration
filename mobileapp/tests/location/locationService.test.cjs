const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function loadService(adapterOverrides = {}) {
  const { LocationServiceError, validateLocationReading } = loadModule(path.join(root, 'src/models/location.ts'));
  const { LocationService } = loadModule(path.join(root, 'src/features/location/locationService.ts'), {
    'expo-location': { Accuracy: { High: 5, Balanced: 3 } },
    'react-native': { Linking: { openSettings: async () => {} }, Platform: { OS: 'ios' } },
  });
  const adapter = {
    hasServicesEnabledAsync: async () => true,
    getForegroundPermissionsAsync: async () => ({ granted: true, status: 'granted', canAskAgain: true }),
    requestForegroundPermissionsAsync: async () => ({ granted: true, status: 'granted', canAskAgain: true }),
    getCurrentPositionAsync: async () => ({
      coords: { latitude: 37.9715, longitude: 23.7257, accuracy: 8 },
      timestamp: 1_700_000_000_000,
    }),
    watchPositionAsync: async () => ({ remove() {} }),
    openSettings: async () => {},
    ...adapterOverrides,
  };
  return { service: new LocationService(adapter), LocationServiceError, validateLocationReading };
}

test('getCurrentPosition throws services_disabled when GPS is off', async () => {
  const { service } = loadService({ hasServicesEnabledAsync: async () => false });
  await assert.rejects(() => service.getCurrentPosition(), { code: 'services_disabled' });
});

test('getCurrentPosition distinguishes permission_denied from permission_blocked', async () => {
  const denied = loadService({
    getForegroundPermissionsAsync: async () => ({ granted: false, status: 'undetermined', canAskAgain: true }),
    requestForegroundPermissionsAsync: async () => ({ granted: false, status: 'denied', canAskAgain: true }),
  });
  await assert.rejects(() => denied.service.getCurrentPosition(), { code: 'permission_denied' });

  const blocked = loadService({
    getForegroundPermissionsAsync: async () => ({ granted: false, status: 'denied', canAskAgain: false }),
    requestForegroundPermissionsAsync: async () => ({ granted: false, status: 'denied', canAskAgain: false }),
  });
  await assert.rejects(() => blocked.service.getCurrentPosition(), { code: 'permission_blocked' });
});

test('getCurrentPosition does not fall back to last known position and throws unavailable when live fix fails', async () => {
  let lastKnownCalled = false;
  const { service } = loadService({
    getCurrentPositionAsync: async () => { throw new Error('timeout'); },
    getLastKnownPositionAsync: async () => {
      lastKnownCalled = true;
      return {
        coords: { latitude: 37.9755, longitude: 23.7224, accuracy: 25 },
        timestamp: 1_700_000_000_500,
      };
    },
  });
  await assert.rejects(() => service.getCurrentPosition(), { code: 'unavailable' });
  assert.equal(lastKnownCalled, false);
});

test('validateLocationReading enforces freshness and accuracy thresholds', () => {
  const { validateLocationReading } = loadService();
  const now = 1_700_000_050_000;

  assert.deepEqual({ ...validateLocationReading(null, now) }, { valid: false, reason: 'missing' });
  assert.deepEqual(
    { ...validateLocationReading({ latitude: 37.97, longitude: 23.72, accuracy: 12, timestamp: now - 20_000 }, now) },
    { valid: false, reason: 'stale' },
  );
  assert.deepEqual(
    { ...validateLocationReading({ latitude: 37.97, longitude: 23.72, accuracy: null, timestamp: now - 1_000 }, now) },
    { valid: false, reason: 'missing_accuracy' },
  );
  assert.deepEqual(
    { ...validateLocationReading({ latitude: 37.97, longitude: 23.72, accuracy: 75, timestamp: now - 1_000 }, now) },
    { valid: false, reason: 'low_accuracy' },
  );
  assert.deepEqual(
    { ...validateLocationReading({ latitude: 37.97, longitude: 23.72, accuracy: 20, timestamp: now - 1_000 }, now) },
    { valid: true },
  );
});

test('watchPosition forwards readings and returns unsubscribe handle', async () => {
  let removed = false;
  let capturedCallback;
  const { service } = loadService({
    watchPositionAsync: async (_options, callback) => {
      capturedCallback = callback;
      return { remove: () => { removed = true; } };
    },
  });
  const updates = [];
  const sub = await service.watchPosition((reading) => updates.push(reading));
  capturedCallback({
    coords: { latitude: 37.97, longitude: 23.72, accuracy: 12 },
    timestamp: 1_700_000_001_000,
  });
  assert.equal(updates.length, 1);
  assert.equal(updates[0].latitude, 37.97);
  assert.equal(updates[0].accuracy, 12);
  sub.remove();
  assert.equal(removed, true);
});
