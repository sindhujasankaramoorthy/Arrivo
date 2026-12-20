import React, {useCallback, useEffect, useState} from 'react';
import {AppState, StatusBar, Alert, View, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import HomeScreen from './screens/HomeScreen';
import CreateAlarmScreen from './screens/CreateAlarmScreen';
import {GeoWake} from './native/GeoWake';
import type {LocationAlarm, PermissionStatus} from './types';
function Main() {
  const [editing, setEditing] = useState<LocationAlarm | undefined>(),
    [screen, setScreen] = useState<'home' | 'create'>('home');
  const [permissions, setPermissions] = useState<PermissionStatus>();
  const [exactAlarmsAllowed, setExactAlarmsAllowed] = useState(true);
  const refreshPermissions = useCallback(async () => {
    const [status, exactAllowed] = await Promise.all([
      GeoWake.getPermissionStatus(),
      GeoWake.canScheduleExactAlarms(),
    ]);
    setPermissions(status);
    setExactAlarmsAllowed(exactAllowed);
    if (status.fine && status.background) {
      await GeoWake.startMonitoring();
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
      const status = await GeoWake.requestPermissions();
      setPermissions(status);
      if (!status.fine) {
        Alert.alert(
          'Precise location required',
          'Allow precise location while using GeoWake to create and monitor destination alarms.',
        );
        return;
      }
      if (!status.background) {
        Alert.alert(
          'Allow location all the time',
          'Android needs background location to notify you when you reach a destination, even when GeoWake is closed.',
          [
            {text: 'Not now', style: 'cancel'},
            {
              text: 'Open settings',
              onPress: () =>
                GeoWake.openBackgroundLocationSettings().catch((e) =>
                  Alert.alert('Settings unavailable', e.message),
                ),
            },
          ],
        );
        return;
      }
      await GeoWake.startMonitoring();
    } catch (e: any) {
      Alert.alert('Permission setup failed', e.message);
    }
  };
  const openReliabilitySettings = () => {
    Alert.alert(
      'Improve background reliability',
      'Android battery management can delay location updates. You can optionally allow GeoWake to run without battery optimization. This is not required for alarms.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Battery settings',
          onPress: () =>
            GeoWake.openBatteryOptimizationSettings().catch((e) =>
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
    <View style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F7FB" />
      {screen === 'home' ? (
        <HomeScreen
          onAdd={openAdd}
          onEdit={openEdit}
          permissions={permissions}
          exactAlarmsAllowed={exactAlarmsAllowed}
          onRequestPermissions={requestPermissions}
          onOpenAppSettings={() =>
            GeoWake.openAppSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            )
          }
          onOpenBackgroundSettings={() =>
            GeoWake.openBackgroundLocationSettings().catch((e) =>
              Alert.alert('Settings unavailable', e.message),
            )
          }
          onOpenExactAlarmSettings={() =>
            GeoWake.openExactAlarmSettings().catch((e) =>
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
    </View>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({container: {flex: 1}});
