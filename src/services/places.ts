import type {Place} from '../types';
import {GeoWake} from '../native/GeoWake';
type Payload = {
  status?: string;
  predictions?: Place[];
  result?: {
    geometry?: {location?: {lat: number; lng: number}};
    formatted_address?: string;
  };
};
async function request(path: string): Promise<Payload> {
  const key = await GeoWake.getPlacesApiKey().catch(() => '');
  if (!key.trim()) {
    throw new Error(
      'Place search is not configured. Tap the map to select a destination.',
    );
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let data: Payload;
  try {
    const response = await fetch(
      'https://maps.googleapis.com/maps/api/place/' +
        path +
        '&key=' +
        encodeURIComponent(key.trim()),
      {signal: controller.signal},
    );
    if (!response.ok) {
      throw new Error();
    }
    data = await response.json();
  } catch {
    throw new Error(
      controller.signal.aborted
        ? 'Place request timed out. Try again.'
        : 'Unable to load places. Check your connection or tap the map.',
    );
  } finally {
    clearTimeout(timer);
  }
  if (data?.status !== 'OK' && data?.status !== 'ZERO_RESULTS') {
    throw new Error(
      'Place lookup unavailable. Try again later or tap the map.',
    );
  }
  return data;
}
export async function searchPlaces(query: string): Promise<Place[]> {
  const data = await request(
    'autocomplete/json?input=' + encodeURIComponent(query.trim()),
  );
  if (data.status === 'ZERO_RESULTS') {
    return [];
  }
  if (!Array.isArray(data.predictions)) {
    throw new Error('Invalid search results. Try another destination.');
  }
  return data.predictions.filter(
    (p) => typeof p?.place_id === 'string' && typeof p.description === 'string',
  );
}
export async function placeDetails(placeId: string) {
  const {result} = await request(
    'details/json?place_id=' +
      encodeURIComponent(placeId) +
      '&fields=geometry,formatted_address,name',
  );
  const point = result?.geometry?.location;
  const address = result?.formatted_address;
  if (
    !point ||
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    Math.abs(point.lat) > 90 ||
    Math.abs(point.lng) > 180 ||
    typeof address !== 'string' ||
    !address.trim()
  ) {
    throw new Error(
      'Destination details incomplete. Tap the map to select it.',
    );
  }
  return {latitude: point.lat, longitude: point.lng, address};
}
