const test = require('node:test');
const assert = require('node:assert/strict');
const bridge = require.resolve('../.test-build/native/GeoWake');
const GeoWake = {searchAddresses: async () => []};
require.cache[bridge] = {exports: {GeoWake}, loaded: true};
const {searchPlaces} = require('../.test-build/services/places');
const park = {description: 'City Park', latitude: 0, longitude: 0};
function mock(t, results) {
  return t.mock.method(GeoWake, 'searchAddresses', async () => results);
}
test('skip empty searches', async (t) => {
  const call = mock(t, []);
  assert.deepEqual(await searchPlaces(' '), []);
  assert.equal(call.mock.callCount(), 0);
});
test('one device lookup returns the label and coordinates', async (t) => {
  const call = mock(t, [park]);
  assert.deepEqual(await searchPlaces(' City Park '), [park]);
  assert.equal(call.mock.callCount(), 1);
  assert.deepEqual(call.mock.calls[0].arguments, ['City Park']);
});
test('empty results are ordinary', async (t) => {
  mock(t, []);
  assert.deepEqual(await searchPlaces('Unknown'), []);
});
test('reject invalid locations', async (t) => {
  mock(t, [
    null,
    {},
    {...park, latitude: 91},
    {...park, longitude: -181},
    {...park, description: ' '},
    {...park, longitude: NaN},
    park,
  ]);
  assert.deepEqual(await searchPlaces('park'), [park]);
});
test('limit search results', async (t) => {
  mock(t, Array(10).fill(park));
  assert.equal((await searchPlaces('park')).length, 5);
});
test('malformed responses suggest manual selection', async (t) => {
  mock(t, {});
  await assert.rejects(searchPlaces('park'), /Tap the map/);
});
test('provider errors stay private', async (t) => {
  t.mock.method(GeoWake, 'searchAddresses', async () => {
    throw new Error('private');
  });
  await assert.rejects(
    searchPlaces('park'),
    (e) => !e.message.includes('private') && e.message.includes('latitude'),
  );
});
