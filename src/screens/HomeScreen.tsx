import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
} from 'react-native';
import {Plus, MapPin, Navigation, LocateFixed} from 'lucide-react-native';
import AlarmCard from '../components/AlarmCard';
import {useAlarmListViewModel} from '../viewmodels/useAlarmListViewModel';
import type {LocationAlarm, PermissionStatus} from '../types';
type Props = {
  onAdd: () => void;
  onEdit: (a: LocationAlarm) => void;
  permissions?: PermissionStatus;
  exactAlarmsAllowed: boolean;
  onRequestPermissions: () => void;
  onOpenAppSettings: () => void;
  onOpenBackgroundSettings: () => void;
  onOpenExactAlarmSettings: () => void;
  onOpenReliabilitySettings: () => void;
};
export default function HomeScreen({
  onAdd,
  onEdit,
  permissions,
  exactAlarmsAllowed,
  onRequestPermissions,
  onOpenAppSettings,
  onOpenBackgroundSettings,
  onOpenExactAlarmSettings,
  onOpenReliabilitySettings,
}: Props) {
  const {
    alarms,
    distances,
    refreshing,
    error,
    distanceError,
    refresh,
    toggle,
    remove,
  } = useAlarmListViewModel(Boolean(permissions?.fine));
  const toggleAlarm = async (a: LocationAlarm, v: boolean) => {
    try {
      await toggle(a, v);
    } catch (e: any) {
      await refresh();
      Alert.alert('Could not update alarm', e.message);
    }
  };
  const confirmRemove = (a: LocationAlarm) =>
    Alert.alert(
      'Delete location alarm?',
      a.title,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await remove(a);
            } catch (e: any) {
              await refresh();
              Alert.alert('Delete failed', e.message);
            }
          },
        },
      ],
      {cancelable: true},
    );
  const permissionMessage = !permissions?.fine
    ? 'Allow precise location to create and monitor destination alarms.'
    : !permissions.background
      ? 'Allow location all the time in Android settings so alarms work when GeoWake is closed.'
      : !permissions.notifications
        ? 'Enable notifications to see alarm and monitoring status.'
        : '';
  const permissionAction = !permissions?.fine
    ? onRequestPermissions
    : !permissions.background
      ? onOpenBackgroundSettings
      : onOpenAppSettings;
  const permissionActionLabel = !permissions?.fine
    ? 'Grant location'
    : !permissions.background
      ? 'Open location settings'
      : 'Notification settings';
  return (
    <View style={s.root}>
      <View style={s.header}>
        <View>
          <Text style={s.kicker}>GEOWAKE</Text>
          <Text style={s.heading}>Your destinations</Text>
          <Text style={s.sub}>Wake up when you arrive.</Text>
        </View>
        <View style={s.logo}>
          <Navigation color="#fff" size={21} />
        </View>
      </View>
      {permissionMessage !== '' && (
        <View style={s.permissionCard}>
          <Text style={s.permissionTitle}>Finish location setup</Text>
          <Text style={s.permissionText}>{permissionMessage}</Text>
          <Pressable style={s.permissionButton} onPress={permissionAction}>
            <Text style={s.permissionButtonText}>{permissionActionLabel}</Text>
          </Pressable>
        </View>
      )}
      {!exactAlarmsAllowed && (
        <View style={s.permissionCard}>
          <Text style={s.permissionTitle}>Snooze may be delayed</Text>
          <Text style={s.permissionText}>
            Allow exact alarms for on-time snooze. Without access, Android may
            deliver snooze later.
          </Text>
          <Pressable
            style={s.permissionButton}
            onPress={onOpenExactAlarmSettings}
          >
            <Text style={s.permissionButtonText}>Exact alarm settings</Text>
          </Pressable>
        </View>
      )}
      <View style={s.summary}>
        <View style={s.summaryIcon}>
          <LocateFixed color="#fff" size={22} />
        </View>
        <View style={s.summaryContent}>
          <Text style={s.summaryTitle}>Location-aware alarms</Text>
          <Text style={s.summarySub}>Your destination, your wake-up call.</Text>
        </View>
        <Text style={s.count}>
          {alarms.filter((a) => a.enabled).length} active
        </Text>
      </View>
      {permissions?.fine && permissions.background && (
        <Pressable style={s.reliability} onPress={onOpenReliabilitySettings}>
          <Text style={s.reliabilityText}>
            Background updates delayed? Review battery settings
          </Text>
        </Pressable>
      )}
      {error !== '' && (
        <Text style={s.distanceError}>Alarms could not be loaded: {error}</Text>
      )}
      {distanceError !== '' && (
        <Text style={s.distanceError}>
          Distance unavailable: {distanceError}
        </Text>
      )}
      <View style={s.section}>
        <Text style={s.sectionTitle}>SAVED ALARMS</Text>
        <Text style={s.sectionCount}>{alarms.length}</Text>
      </View>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        {alarms.length === 0 ? (
          <View style={s.empty}>
            <View style={s.emptyIcon}>
              <MapPin color="#6D5DFB" size={28} />
            </View>
            <Text style={s.emptyTitle}>No destinations yet</Text>
            <Text style={s.emptyText}>
              Add a place and GeoWake will alert you when you reach it.
            </Text>
            <Pressable style={s.primary} onPress={onAdd}>
              <Plus color="#fff" />
              <Text style={s.primaryText}>Create your first alarm</Text>
            </Pressable>
          </View>
        ) : (
          alarms.map((a) => (
            <AlarmCard
              key={a.id}
              alarm={a}
              distance={distances[a.id]}
              onToggle={(v) => toggleAlarm(a, v)}
              onDelete={() => confirmRemove(a)}
              onEdit={() => onEdit(a)}
            />
          ))
        )}
      </ScrollView>
      <Pressable style={s.fab} onPress={onAdd}>
        <Plus color="#fff" size={25} />
        <Text style={s.fabText}>New alarm</Text>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F7FB',
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  kicker: {fontSize: 11, fontWeight: '800', letterSpacing: 2, color: '#6D5DFB'},
  heading: {fontSize: 27, fontWeight: '800', color: '#191927', marginTop: 7},
  sub: {color: '#858596', marginTop: 4},
  logo: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#6D5DFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCard: {
    backgroundColor: '#FFF7E8',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFE7B7',
  },
  permissionTitle: {color: '#554019', fontWeight: '800'},
  permissionText: {
    color: '#78633C',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  permissionButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#6D5DFB',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 10,
  },
  permissionButtonText: {color: '#fff', fontWeight: '700', fontSize: 12},
  reliability: {marginTop: -15, marginBottom: 18},
  reliabilityText: {
    fontSize: 11,
    color: '#77778A',
    textDecorationLine: 'underline',
  },
  distanceError: {color: '#9A5522', fontSize: 12, marginBottom: 12},
  summary: {
    backgroundColor: '#24223A',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 27,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#514B86',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryContent: {flex: 1},
  summaryTitle: {color: '#fff', fontWeight: '700'},
  summarySub: {color: '#C1BED7', fontSize: 11, marginTop: 4},
  count: {color: '#D6D1FF', fontSize: 11, fontWeight: '700'},
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#77778A',
  },
  sectionCount: {fontSize: 11, color: '#9B9BA9'},
  empty: {alignItems: 'center', paddingTop: 50, paddingHorizontal: 20},
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: '#F0EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#222232',
    marginTop: 17,
  },
  emptyText: {
    textAlign: 'center',
    color: '#88889A',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 18,
  },
  primary: {
    backgroundColor: '#6D5DFB',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryText: {color: '#fff', fontWeight: '700'},
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    backgroundColor: '#6D5DFB',
    borderRadius: 18,
    paddingHorizontal: 19,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 5,
  },
  fabText: {color: '#fff', fontWeight: '700'},
});
