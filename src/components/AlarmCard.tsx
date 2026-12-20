import React from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';
import {Trash2} from 'lucide-react-native';
import type {LocationAlarm} from '../types';
export default function AlarmCard({
  alarm,
  distance,
  onToggle,
  onDelete,
  onEdit,
}: {
  alarm: LocationAlarm;
  distance?: number;
  onToggle: (v: boolean) => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Edit ' + alarm.title + ', ' + alarm.address}
          onPress={onEdit}
          style={s.edit}
        >
          <View style={s.icon}>
            <View style={s.ring}>
              <View style={s.inner}>
                <View style={s.dot} />
              </View>
            </View>
          </View>
          <View style={s.content}>
            <Text style={s.title} numberOfLines={3}>
              {alarm.title}
            </Text>
            <Text style={s.address} numberOfLines={2}>
              {alarm.address}
            </Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={alarm.title}
          accessibilityState={{checked: alarm.enabled}}
          style={s.switchArea}
          onPress={() => onToggle(!alarm.enabled)}
        >
          <View style={[s.track, alarm.enabled && s.on]}>
            <View style={s.thumb} />
          </View>
        </Pressable>
      </View>
      <View style={s.bottom}>
        <Pressable style={s.details} onPress={onEdit} accessible={false}>
          <View style={s.gold} />
          <View style={s.content}>
            <Text style={s.meta}>
              Trigger radius <Text style={s.radius}>{alarm.radius} m</Text>
            </Text>
            {distance !== undefined && (
              <Text style={s.distance}>
                Distance now{' '}
                {distance < 1000
                  ? Math.round(distance) + ' m'
                  : (distance / 1000).toFixed(1) + ' km'}
              </Text>
            )}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Delete ' + alarm.title}
          style={s.delete}
          onPress={onDelete}
        >
          <Trash2 color="#575379" size={17} strokeWidth={1.6} />
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingTop: 17,
    paddingBottom: 5,
    borderRadius: 23,
    borderColor: '#EDE6DB',
    borderWidth: 1,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#60566C',
  },
  top: {flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 15},
  edit: {flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1},
  icon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1EDFC',
  },
  ring: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D5CBFA',
  },
  inner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BEB1F7',
  },
  dot: {width: 10, height: 10, borderRadius: 5, backgroundColor: '#604BE3'},
  content: {flex: 1},
  title: {
    color: '#17172E',
    fontFamily: 'serif',
    fontWeight: '700',
    fontSize: 19,
    letterSpacing: -0.3,
    includeFontPadding: false,
  },
  address: {color: '#595A74', fontSize: 12, lineHeight: 17, marginTop: 5},
  switchArea: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  track: {
    width: 48,
    height: 28,
    padding: 3,
    borderRadius: 15,
    backgroundColor: '#DCD5C5',
  },
  on: {backgroundColor: '#5A46D6', alignItems: 'flex-end'},
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFF',
    elevation: 2,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DF',
    paddingTop: 5,
  },
  details: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gold: {height: 7, width: 7, borderRadius: 4, backgroundColor: '#CE9329'},
  meta: {fontSize: 13, color: '#565674'},
  radius: {fontWeight: '700', color: '#212145'},
  distance: {fontSize: 12, marginTop: 4, color: '#5845BF'},
  delete: {
    height: 48,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
});
