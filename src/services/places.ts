import {GeoWake} from '../native/GeoWake';
import type {Place} from '../types';

function valid(value: unknown): value is Place {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const {description, latitude, longitude} = value as Partial<Place>;
  return (
    typeof description === 'string' &&
    !!description.trim() &&
    typeof latitude === 'number' &&
    Math.abs(latitude) <= 90 &&
    typeof longitude === 'number' &&
    Math.abs(longitude) <= 180
  );
}

export async function searchPlaces(text: string): Promise<Place[]> {
  const query = text.trim();
  if (!query) {
    return [];
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error()), 12000);
    });
    const results = await Promise.race([
      GeoWake.searchAddresses(query),
      timeout,
    ]);
    if (!Array.isArray(results)) {
      throw new Error();
    }
    return results.filter(valid).slice(0, 5);
  } catch {
    throw new Error(
      'Address search unavailable. Tap the map or enter latitude, longitude.',
    );
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
