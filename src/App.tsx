import React, {useCallback, useEffect, useState} from 'react';
import {AppState, StatusBar, Alert, StyleSheet} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import HomeScreen from './screens/HomeScreen';
import CreateAlarmScreen from './screens/CreateAlarmScreen';
import {Arrivo} from './native/Arrivo';
import type {LocationAlarm, PermissionStatus} from './types';
function Main() {
  const [editing, setEditing] = useState<LocationAlarm | undefined>(),
    [screen, setScreen] = useState<'home' | 'create'>('home');
  const [permissions, setPermissions] = useState<PermissionStatus>();
  const [exactAlarmsAllowed, setExactAlarmsAllowed] = useState(true);
  const refreshPermissions = useCallback(async () => {
    const [status, exactAllowed] = await Promise.all([
      Arrivo.getPermissionStatus(),
      Arrivo.canScheduleExactAlarms(),
    ]);
    setPermissions(status);
    setExactAlarmsAllowed(exactAllowed);
    if (status.fine && status.background) {
      await Arrivo.startMonitoring();
    }
  }, []);
  useEffect(() => {
    refreshPermissions().catch((e) =>
      Alert.alert('Setup incomplete', e.message),
    );
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshPermissions().catch((e) =>
          Alert.alert('Setup incomplete', e.message),
        );
      }
    });
    return () => listener.remove();
  }, [refreshPermissions]);
  const requestPermissions = async () => {
    try {
      const status = await Arrivo.requestPermissions();
      setPermissions(status);
      if (!status.fine) {
        Alert.alert(
          'Precise location required',
          'Allow precise location while using Arrivo to create and monitor destination alarms.',
        );
        return;
      }
      if (!status.background) {
        Alert.alert(
          'Allow location all the time',
          'Android needs background location to notify you when you reach a destination, even when Arrivo is closed.',
          [
            {text: 'Not now', style: 'cancel'},
            {
              text: 'Open settings',
              onPress: () =>
                Arrivo.openBackgroundLocationSettings().catch((e) =>
                  Alert.alert('Settings unavailable', e.message),
                ),
            },
          ],
        );
        return;
      }
      await Arrivo.startMonitoring();
    } catch (e: any) {
      Alert.alert('Permission setup failed', e.message);
    }
  };
  const openReliabilitySettings = () => {
    Alert.alert(
      'Improve background reliability',
      'Android battery management can delay location updates. You can optionally allow Arrivo to run without battery optimization. This is not required for alarms.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Battery settings',
          onPress: () =>
            Arrivo.openBatteryOptimizationSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            ),
        },
      ],
    );
  };
  const openEdit = (a: LocationAlarm) => {
    setEditing(a);
    setScreen('create');
  };
  const openAdd = () => {
    if (!permissions?.fine || !permissions.background) {
      requestPermissions();
      return;
    }
    setEditing(undefined);
    setScreen('create');
  };
  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F4EC" />
      {screen === 'home' ? (
        <HomeScreen
          onAdd={openAdd}
          onEdit={openEdit}
          permissions={permissions}
          exactAlarmsAllowed={exactAlarmsAllowed}
          onRequestPermissions={requestPermissions}
          onOpenAppSettings={() =>
            Arrivo.openAppSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            )
          }
          onOpenBackgroundSettings={() =>
            Arrivo.openBackgroundLocationSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            )
          }
          onOpenExactAlarmSettings={() =>
            Arrivo.openExactAlarmSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            )
          }
          onOpenReliabilitySettings={openReliabilitySettings}
        />
      ) : (
        <CreateAlarmScreen
          editing={editing}
          showUserLocation={Boolean(permissions?.fine)}
          onBack={() => setScreen('home')}
          onSaved={() => setScreen('home')}
        />
      )}
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <Main />
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({container: {flex: 1, backgroundColor: '#F8F4EC'}});
