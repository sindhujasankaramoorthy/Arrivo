const test = require('node:test');
const assert = require('node:assert/strict');
const {buildAlarm, parseCoordinates} = require('../.test-build/domain/alarm');
const draft = {
  selected: true,
  title: ' Work ',
  address: ' Office ',
  latitude: 0,
  longitude: 0,
  radius: 300,
  snoozeMinutes: 5,
  vibration: true,
  sound: 'default',
};
test('new alarms accept zero coordinates and trim labels', () => {
  const a = buildAlarm(draft);
  assert.equal(a.enabled, true);
  assert.equal(a.title, 'Work');
  assert.equal(a.address, 'Office');
  assert.ok(a.id);
  assert.ok(!('selected' in a));
});
test('editing preserves identity, timestamp and paused state', () => {
  const a = {...buildAlarm(draft), enabled: false, createdAt: 1};
  assert.deepEqual(buildAlarm({...draft, radius: 500}, a), {...a, radius: 500});
});
for (const invalid of [
  {selected: false},
  {title: ' '},
  {address: ''},
  {latitude: 91},
  {longitude: -181},
  {latitude: NaN},
  {radius: 0},
  {radius: 99},
  {radius: 1001},
  {snoozeMinutes: 6},
  {radius: Infinity},
  {snoozeMinutes: 1.5},
])
  test('reject invalid ' + JSON.stringify(invalid), () =>
    assert.throws(() => buildAlarm({...draft, ...invalid})),
  );

test('manual coordinates accept signed decimal degrees', () =>
  assert.deepEqual(parseCoordinates(' -12.3, +180 '), {
    latitude: -12.3,
    longitude: 180,
  }));
test('manual coordinates reject malformed or out of range values', () => {
  for (const input of [
    '1,',
    ' ,2',
    '1,2,3',
    '91,0',
    '0,-181',
    'NaN,1',
    '0x12,1',
  ])
    assert.equal(parseCoordinates(input), null);
});
