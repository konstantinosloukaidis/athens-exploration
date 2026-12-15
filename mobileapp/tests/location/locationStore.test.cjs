const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function loadStore(serviceOverrides = {}) {
  const locationModel = loadModule(path.join(root, 'src/models/location.ts'));
  const { LocationServiceError } = locationModel;
  const locationService = {
    isServicesEnabled: async () => true,
    getPermissionStatus: async () => 'granted',
    getCurrentPosition: async () => ({
      latitude: 37.9715,
      longitude: 23.7257,
      accuracy: 10,
      timestamp: 1_700_000_000_000,
    }),
    watchPosition: async () => ({ remove() {} }),
    openSettings: async () => {},
    ...serviceOverrides,
  };
  const { useLocationStore } = loadModule(path.join(root, 'src/stores/locationStore.ts'), {
    'expo-location': { Accuracy: { High: 5, Balanced: 3 } },
    'react-native': { Linking: { openSettings: async () => {} }, Platform: { OS: 'ios' } },
    '../models/location': locationModel,
    '../features/location/locationService': { locationService },
  });
  return { store: useLocationStore, LocationServiceError };
}

test('fetchCurrentPosition stores fresh reading on success and maps typed errors', async () => {
  const { store, LocationServiceError } = loadStore({
    getCurrentPosition: async () => ({
      latitude: 37.9755,
      longitude: 23.7224,
      accuracy: 14,
      timestamp: 1_700_000_010_000,
    }),
  });

  const reading = await store.getState().fetchCurrentPosition();
  assert.equal(reading.latitude, 37.9755);
  assert.equal(store.getState().status, 'ready');
  assert.equal(store.getState().permission, 'granted');
  assert.equal(store.getState().errorCode, null);

  const blocked = loadStore({
    getCurrentPosition: async () => { throw new blocked.LocationServiceError('permission_blocked'); },
  });
  assert.equal(await blocked.store.getState().fetchCurrentPosition(), null);
  assert.equal(blocked.store.getState().status, 'permission_blocked');
  assert.equal(blocked.store.getState().permission, 'blocked');
  assert.equal(blocked.store.getState().errorCode, 'permission_blocked');

  const disabled = loadStore({
    getCurrentPosition: async () => { throw new disabled.LocationServiceError('services_disabled'); },
  });
  assert.equal(await disabled.store.getState().fetchCurrentPosition(), null);
  assert.equal(disabled.store.getState().status, 'services_disabled');
  assert.equal(disabled.store.getState().servicesEnabled, false);
});

test('startWatching updates currentLocation and stopWatching/reset unsubscribe cleanly', async () => {
  let removedCount = 0;
  let onUpdateCb;
  let onErrorCb;
  const { store, LocationServiceError } = loadStore({
    watchPosition: async (onUpdate, onError) => {
      onUpdateCb = onUpdate;
      onErrorCb = onError;
      return { remove: () => { removedCount += 1; } };
    },
  });

  await store.getState().startWatching();
  onUpdateCb({ latitude: 37.97, longitude: 23.72, accuracy: 18, timestamp: 1_700_000_020_000 });
  assert.equal(store.getState().status, 'watching');
  assert.equal(store.getState().currentLocation.accuracy, 18);

  onErrorCb(new LocationServiceError('unavailable', 'signal lost'));
  assert.equal(store.getState().status, 'error');
  assert.equal(store.getState().errorCode, 'unavailable');

  store.getState().stopWatching();
  assert.equal(removedCount, 1);
  assert.equal(store.getState().status, 'ready');

  // Late callback after stopWatching must be ignored.
  onUpdateCb({ latitude: 38.0, longitude: 24.0, accuracy: 5, timestamp: 1_700_000_030_000 });
  assert.equal(store.getState().currentLocation.latitude, 37.97);

  store.getState().reset();
  assert.equal(store.getState().status, 'idle');
  assert.equal(store.getState().currentLocation, null);
});
