import {Arrivo} from '../native/Arrivo';
import type {LocationAlarm} from '../types';

export const alarmRepository = {
  getAll: (): Promise<LocationAlarm[]> => Arrivo.getAlarms(),
  save: (alarm: LocationAlarm): Promise<void> => Arrivo.saveAlarm(alarm),
  setEnabled: (id: string, enabled: boolean): Promise<void> =>
    Arrivo.setAlarmEnabled(id, enabled),
  delete: (id: string): Promise<void> => Arrivo.deleteAlarm(id),
  getDistances: (): Promise<Record<string, number>> => Arrivo.getDistances(),
};
