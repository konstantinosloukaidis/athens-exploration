const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const geo = loadModule(path.join(root, 'src/features/location/geo.ts'));

test('haversineDistanceMeters computes distance between Athens landmarks', () => {
  const acropolis = { latitude: 37.9715, longitude: 23.7257 };
  const agora = { latitude: 37.9755, longitude: 23.7224 };
  const meters = geo.haversineDistanceMeters(acropolis, agora);
  assert.ok(meters > 450 && meters < 600, `expected ~530m, got ${meters}`);
  assert.equal(geo.haversineDistanceMeters(acropolis, acropolis), 0);
});

test('calculateBearingDegrees returns compass bearing in [0, 360)', () => {
  const origin = { latitude: 37.97, longitude: 23.72 };
  const north = { latitude: 37.98, longitude: 23.72 };
  const east = { latitude: 37.97, longitude: 23.73 };
  const south = { latitude: 37.96, longitude: 23.72 };
  const west = { latitude: 37.97, longitude: 23.71 };

  assert.ok(Math.abs(geo.calculateBearingDegrees(origin, north) - 0) < 1);
  assert.ok(Math.abs(geo.calculateBearingDegrees(origin, east) - 90) < 1);
  assert.ok(Math.abs(geo.calculateBearingDegrees(origin, south) - 180) < 1);
  assert.ok(Math.abs(geo.calculateBearingDegrees(origin, west) - 270) < 1);
});

test('isWithinRadius checks inclusive threshold and rejects negative radius', () => {
  const a = { latitude: 37.9715, longitude: 23.7257 };
  const b = { latitude: 37.9717, longitude: 23.7257 };
  const distance = geo.haversineDistanceMeters(a, b);
  assert.equal(geo.isWithinRadius(a, b, distance + 1), true);
  assert.equal(geo.isWithinRadius(a, b, distance - 1), false);
  assert.equal(geo.isWithinRadius(a, a, -5), false);
});

test('formatDistance and formatCoordinates format values cleanly', () => {
  assert.equal(geo.formatDistance(-10), '0 m');
  assert.equal(geo.formatDistance(42.4), '42 m');
  assert.equal(geo.formatDistance(1250), '1.3 km');
  assert.equal(geo.formatCoordinates({ latitude: 37.971534, longitude: 23.725719 }, 4), '37.9715, 23.7257');
});
