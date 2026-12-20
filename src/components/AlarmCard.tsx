import React from 'react';
import {View, Text, Pressable, StyleSheet, Switch} from 'react-native';
import {MapPin, Trash2} from 'lucide-react-native';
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
    <Pressable style={s.card} onPress={onEdit}>
      <View style={s.top}>
        <View style={s.pin}>
          <MapPin color="#6D5DFB" size={19} />
        </View>
        <View style={s.content}>
          <Text style={s.title}>{alarm.title}</Text>
          <Text style={s.address} numberOfLines={1}>
            {alarm.address}
          </Text>
        </View>
        <Switch
          value={alarm.enabled}
          onValueChange={onToggle}
          trackColor={{true: '#6D5DFB'}}
        />
      </View>
      <View style={s.bottom}>
        <View>
          <Text style={s.meta}>Trigger radius · {alarm.radius} m</Text>
          {distance !== undefined && (
            <Text style={s.distance}>
              Distance now ·{' '}
              {distance < 1000
                ? `${Math.round(distance)} m`
                : `${(distance / 1000).toFixed(1)} km`}
            </Text>
          )}
        </View>
        <Pressable onPress={onDelete} hitSlop={10}>
          <Trash2 color="#9AA0AE" size={18} />
        </Pressable>
      </View>
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECECF3',
  },
  top: {flexDirection: 'row', alignItems: 'center', gap: 12},
  pin: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F0EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {flex: 1},
  title: {fontSize: 16, fontWeight: '700', color: '#171725'},
  address: {fontSize: 12, color: '#858596', marginTop: 4},
  bottom: {
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F5',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meta: {fontSize: 12, color: '#77778A'},
  distance: {fontSize: 11, color: '#6D5DFB', marginTop: 4},
});
