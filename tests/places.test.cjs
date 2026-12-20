const test = require('node:test');
const assert = require('node:assert/strict');
const bridge = require.resolve('../.test-build/native/GeoWake');
const GeoWake = {getPlacesApiKey: async () => 'test-only'};
require.cache[bridge] = {exports: {GeoWake}, loaded: true};
const {searchPlaces, placeDetails} = require('../.test-build/services/places');
function respond(t, payload) {
  return t.mock.method(global, 'fetch', async () => ({
    ok: true,
    json: async () => payload,
  }));
}
test('empty results are ordinary', async (t) => {
  const fetch = respond(t, {status: 'ZERO_RESULTS'});
  assert.deepEqual(await searchPlaces('A & B'), []);
  assert.match(fetch.mock.calls[0].arguments[0], /A%20%26%20B/);
});
test('missing key prevents network requests', async (t) => {
  t.mock.method(GeoWake, 'getPlacesApiKey', async () => ' ');
  const fetch = respond(t, {});
  await assert.rejects(searchPlaces('abc'), /not configured/);
  assert.equal(fetch.mock.callCount(), 0);
});
test('ignore malformed suggestions', async (t) => {
  const place = {place_id: '1', description: 'Park'};
  respond(t, {status: 'OK', predictions: [null, {}, place]});
  assert.deepEqual(await searchPlaces('Park'), [place]);
});
test('provider errors remain private', async (t) => {
  respond(t, {status: 'REQUEST_DENIED', error_message: 'private'});
  await assert.rejects(
    searchPlaces('Park'),
    (e) => !e.message.includes('private') && e.message.includes('unavailable'),
  );
});
test('network errors do not expose request URLs', async (t) => {
  t.mock.method(global, 'fetch', async (url) => {
    throw new Error(url);
  });
  await assert.rejects(
    searchPlaces('Park'),
    (e) => !e.message.includes('test-only') && e.message.includes('connection'),
  );
});
test('reject out of range coordinates', async (t) => {
  respond(t, {
    status: 'OK',
    result: {
      geometry: {location: {lat: 91, lng: 0}},
      formatted_address: 'Park',
    },
  });
  await assert.rejects(placeDetails('1'), /incomplete/);
});
test('map coordinates and address', async (t) => {
  respond(t, {
    status: 'OK',
    result: {
      geometry: {location: {lat: 0, lng: -2}},
      formatted_address: 'Park',
    },
  });
  assert.deepEqual(await placeDetails('1'), {
    latitude: 0,
    longitude: -2,
    address: 'Park',
  });
});
