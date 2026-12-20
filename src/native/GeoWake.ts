import {NativeModules, Platform} from 'react-native';
import type {LocationAlarm, PermissionStatus} from '../types';
type Native = {
  readonly mapsConfigured: boolean;
  readonly placesConfigured: boolean;
  requestPermissions(): Promise<PermissionStatus>;
  getPermissionStatus(): Promise<PermissionStatus>;
  openAppSettings(): Promise<void>;
  openBackgroundLocationSettings(): Promise<void>;
  openBatteryOptimizationSettings(): Promise<void>;
  openExactAlarmSettings(): Promise<void>;
  canScheduleExactAlarms(): Promise<boolean>;
  pickAlarmSound(currentUri: string | null): Promise<string | null>;
  getPlacesApiKey(): Promise<string>;
  saveAlarm(alarm: LocationAlarm): Promise<void>;
  getAlarms(): Promise<LocationAlarm[]>;
  setAlarmEnabled(id: string, enabled: boolean): Promise<void>;
  deleteAlarm(id: string): Promise<void>;
  stopRinging(): Promise<void>;
  getCurrentLocation(): Promise<{latitude: number; longitude: number} | null>;
  getDistances(): Promise<Record<string, number>>;
  startMonitoring(): Promise<void>;
};
const api: Native = NativeModules.GeoWakeModule;
if (Platform.OS !== 'android' || !api) {
  console.warn('GeoWake native Android module is unavailable.');
}
export const GeoWake = api;
