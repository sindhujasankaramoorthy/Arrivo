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
import {Plus, MapPin, Navigation, ChevronRight} from 'lucide-react-native';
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
  const permissionMessage = !permissions
    ? ''
    : !permissions.fine
      ? 'Allow precise location to create and monitor destination alarms.'
      : !permissions.background
        ? 'Allow location all the time in Android settings so alarms work when Arrivo is closed.'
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

  const activeCount = alarms.filter((a) => a.enabled).length;
  return (
    <View style={s.root}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={['#5846CA']}
          />
        }
      >
        <View style={s.header}>
          <Text style={s.kicker}>ARRIVO</Text>
          <View style={s.logo}>
            <Navigation size={18} color="#252448" strokeWidth={1.7} />
          </View>
        </View>
        <Text accessibilityRole="header" style={s.heading}>
          Where to next?
        </Text>
        <Text style={s.sub}>
          Rest easy. We&#8217;ll wake you the moment you arrive.
        </Text>
        <View style={s.summary}>
          <View pointerEvents="none" style={s.orbit}>
            <View style={[s.ring, s.outer]} />
            <View style={[s.ring, s.middle]} />
            <View style={[s.ring, s.inner]} />
            <View style={s.sun} />
          </View>
          <Text style={s.summaryTitle}>LOCATION-AWARE ALARMS</Text>
          <View
            style={s.countRow}
            accessible
            accessibilityLabel={activeCount + ' active alarms'}
          >
            <Text style={s.count}>{activeCount}</Text>
            <Text style={s.active}>active</Text>
          </View>
          <Text style={s.summarySub}>Your destination, your wake-up call.</Text>
        </View>
        {permissionMessage !== '' && (
          <View style={s.permissionCard}>
            <Text style={s.permissionTitle}>Finish location setup</Text>
            <Text style={s.permissionText}>{permissionMessage}</Text>
            <Pressable style={s.permissionButton} onPress={permissionAction}>
              <Text style={s.permissionButtonText}>
                {permissionActionLabel}
              </Text>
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

        {permissions?.fine && permissions.background && (
          <Pressable
            accessibilityRole="button"
            style={s.reliability}
            onPress={onOpenReliabilitySettings}
          >
            <Text style={s.reliabilityText}>
              Background updates delayed?{' '}
              <Text style={s.link}>Review battery settings</Text>
            </Text>
            <ChevronRight size={16} color="#5946CF" />
          </Pressable>
        )}
        {error !== '' && (
          <Text style={s.distanceError}>
            Alarms could not be loaded: {error}
          </Text>
        )}
        {distanceError !== '' && (
          <Text style={s.distanceError}>
            Distance unavailable: {distanceError}
          </Text>
        )}
        <View style={s.section}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            SAVED ALARMS
          </Text>
          <Text style={s.sectionCount}>{alarms.length}</Text>
        </View>
        {alarms.length === 0 ? (
          <View style={s.empty}>
            <MapPin color="#5846CA" size={26} />
            <Text style={s.emptyTitle}>No destinations yet</Text>
            <Text style={s.emptyText}>
              Tap New alarm to choose your first stop.
            </Text>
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
      <View style={s.footer}>
        <Pressable
          accessibilityRole="button"
          style={({pressed}) => [s.newAlarm, pressed && s.pressed]}
          onPress={onAdd}
        >
          <View style={s.plus}>
            <Plus color="#1D1C38" size={17} strokeWidth={2.2} />
          </View>
          <Text style={s.buttonText}>New alarm</Text>
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F8F4EC'},
  scroll: {flex: 1},
  page: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 19,
  },
  kicker: {
    fontSize: 11,
    letterSpacing: 3.2,
    fontWeight: '700',
    color: '#6049E2',
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    borderColor: '#E8DFCF',
    borderWidth: 1,
  },
  heading: {
    fontFamily: 'serif',
    fontSize: 35,
    letterSpacing: -1.2,
    color: '#16162C',
    fontWeight: '700',
    includeFontPadding: false,
  },
  sub: {
    fontSize: 15,
    lineHeight: 21,
    color: '#595B73',
    marginTop: 6,
    marginBottom: 22,
  },
  summary: {
    backgroundColor: '#2B2A5B',
    borderRadius: 26,
    paddingHorizontal: 21,
    paddingTop: 20,
    paddingBottom: 13,
    overflow: 'hidden',
    marginBottom: 12,
  },
  orbit: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: '14%',
    width: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  outer: {width: 198, height: 198, borderRadius: 99},
  middle: {width: 138, height: 138, borderRadius: 69},
  inner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderColor: 'rgba(237,189,99,0.48)',
  },
  sun: {width: 11, height: 11, borderRadius: 6, backgroundColor: '#EDBD63'},
  summaryTitle: {
    color: '#F3EFFF',
    fontSize: 11,
    letterSpacing: 1.35,
    fontWeight: '700',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 9,
    marginVertical: 4,
    paddingRight: 54,
  },
  count: {
    fontFamily: 'serif',
    fontSize: 49,
    color: '#FFF',
    includeFontPadding: false,
  },
  active: {color: '#F4C66F', fontWeight: '600', fontSize: 14},
  summarySub: {fontSize: 13, lineHeight: 18, color: '#E5E2FC'},
  permissionCard: {
    backgroundColor: '#FFFCF6',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E7DECD',
    padding: 16,
    marginBottom: 12,
  },
  permissionTitle: {color: '#242348', fontWeight: '700'},
  permissionText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#565571',
    marginTop: 5,
  },
  permissionButton: {
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 15,
    backgroundColor: '#302E60',
    borderRadius: 24,
    marginTop: 12,
  },
  permissionButtonText: {color: '#fff', fontSize: 13, fontWeight: '600'},
  reliability: {
    backgroundColor: '#FCF9F3',
    borderWidth: 1,
    borderColor: '#E8DFD0',
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: 10,
  },
  reliabilityText: {flex: 1, fontSize: 13, lineHeight: 17, color: '#555570'},
  link: {color: '#5842D1', fontWeight: '600'},
  distanceError: {marginTop: 10, color: '#8C4519', fontSize: 13},
  section: {
    marginTop: 26,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 2,
    color: '#555575',
    fontWeight: '700',
    flexShrink: 1,
  },
  sectionCount: {
    fontWeight: '700',
    fontSize: 12,
    color: '#43348F',
    backgroundColor: '#EEE8FC',
    borderRadius: 15,
    minWidth: 25,
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  empty: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#FFFCF8',
    borderWidth: 1,
    borderColor: '#ECE4D7',
    borderRadius: 22,
  },
  emptyTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#201F40',
    fontSize: 21,
    marginTop: 12,
  },
  emptyText: {
    color: '#606078',
    marginTop: 6,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 18,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  newAlarm: {
    backgroundColor: '#1D1C38',
    minHeight: 58,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 40,
    flexDirection: 'row',
    gap: 11,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  pressed: {backgroundColor: '#35335D'},
  plus: {
    backgroundColor: '#EDBD63',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {fontWeight: '700', color: '#FFF', fontSize: 16, flexShrink: 1},
});
