import type {LocationAlarm} from '../types';
type Draft = Omit<LocationAlarm, 'id' | 'enabled' | 'createdAt'> & {
  selected: boolean;
};
export function buildAlarm(
  {selected, ...draft}: Draft,
  existing?: LocationAlarm,
): LocationAlarm {
  const {title, address, latitude, longitude, radius, snoozeMinutes} = draft;
  if (
    !selected ||
    !address.trim() ||
    !(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)
  ) {
    throw new Error('Search for a place or tap the map to select a location.');
  }
  if (!title.trim()) {
    throw new Error('Enter an alarm name.');
  }
  if (
    !Number.isFinite(radius) ||
    radius < 100 ||
    radius > 1000 ||
    ![5, 10, 15].includes(snoozeMinutes)
  ) {
    throw new Error(
      'Choose a radius of 100 to 1000 m and snooze for 5, 10 or 15 minutes.',
    );
  }
  const now = Date.now();
  return {
    ...draft,
    title: title.trim(),
    address: address.trim(),
    id:
      existing?.id ??
      now.toString(36) + '-' + Math.random().toString(36).slice(2, 10),
    enabled: existing?.enabled ?? true,
    createdAt: existing?.createdAt ?? now,
  };
}

export function parseCoordinates(input: string) {
  const parts = input.split(',').map((value) => value.trim());
  if (
    parts.length !== 2 ||
    parts.some((value) => !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(value))
  ) {
    return null;
  }
  const [latitude, longitude] = parts.map(Number);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null;
  }
  return {latitude, longitude};
}
