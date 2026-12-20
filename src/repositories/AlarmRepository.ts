import {GeoWake} from '../native/GeoWake';
import type {LocationAlarm} from '../types';

export const alarmRepository = {
  getAll: (): Promise<LocationAlarm[]> => GeoWake.getAlarms(),
  save: (alarm: LocationAlarm): Promise<void> => GeoWake.saveAlarm(alarm),
  setEnabled: (id: string, enabled: boolean): Promise<void> =>
    GeoWake.setAlarmEnabled(id, enabled),
  delete: (id: string): Promise<void> => GeoWake.deleteAlarm(id),
  getDistances: (): Promise<Record<string, number>> => GeoWake.getDistances(),
};
