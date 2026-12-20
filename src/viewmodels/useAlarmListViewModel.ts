import {useCallback, useEffect, useState} from 'react';
import {AppState} from 'react-native';
import {alarmRepository} from '../repositories/AlarmRepository';
import type {LocationAlarm} from '../types';

export function useAlarmListViewModel(locationAllowed: boolean) {
  const [alarms, setAlarms] = useState<LocationAlarm[]>([]);
  const [distances, setDistances] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [distanceError, setDistanceError] = useState('');

  const load = useCallback(async () => {
    try {
      setAlarms(await alarmRepository.getAll());
      setError('');
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setError(message);
      throw reason;
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } catch {
      // The visible error state is set by load.
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const toggle = useCallback(
    async (alarm: LocationAlarm, enabled: boolean) => {
      await alarmRepository.setEnabled(alarm.id, enabled);
      await load();
    },
    [load],
  );

  const remove = useCallback(
    async (alarm: LocationAlarm) => {
      await alarmRepository.delete(alarm.id);
      await load();
    },
    [load],
  );

  const updateDistances = useCallback(async () => {
    try {
      setDistances(await alarmRepository.getDistances());
      setDistanceError('');
    } catch (reason) {
      setDistanceError(
        reason instanceof Error ? reason.message : String(reason),
      );
    }
  }, []);

  useEffect(() => {
    const reload = () => load().catch(() => undefined);
    reload();
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        reload();
      }
    });
    return () => listener.remove();
  }, [load]);

  useEffect(() => {
    if (!locationAllowed || !alarms.some((alarm) => alarm.enabled)) {
      setDistanceError('');
      setDistances({});
      return;
    }
    const updateIfActive = () => {
      if (AppState.currentState === 'active') {
        updateDistances();
      }
    };
    updateIfActive();
    const timer = setInterval(updateIfActive, 30_000);
    return () => clearInterval(timer);
  }, [alarms, locationAllowed, updateDistances]);

  return {
    alarms,
    distances,
    refreshing,
    error,
    distanceError,
    load,
    refresh,
    toggle,
    remove,
  };
}
