import {buildAlarm, parseCoordinates} from '../domain/alarm';
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import MapView, {
  Circle,
  Marker,
  MapPressEvent,
  Region,
} from 'react-native-maps';
import {ArrowLeft, Search, MapPin, Check, Volume2} from 'lucide-react-native';
import {GeoWake} from '../native/GeoWake';
import {alarmRepository} from '../repositories/AlarmRepository';
import {searchPlaces, placeDetails} from '../services/places';
import type {LocationAlarm, Place} from '../types';
const initial: Region = {
  latitude: 20,
  longitude: 0,
  latitudeDelta: 80,
  longitudeDelta: 80,
};
export default function CreateAlarmScreen({
  onBack,
  onSaved,
  editing,
  showUserLocation,
}: {
  onBack: () => void;
  onSaved: () => void;
  editing?: LocationAlarm;
  showUserLocation: boolean;
}) {
  const [region, setRegion] = useState<Region>(initial),
    [point, setPoint] = useState({
      latitude: initial.latitude,
      longitude: initial.longitude,
    }),
    [selected, setSelected] = useState(Boolean(editing)),
    [title, setTitle] = useState(editing?.title || ''),
    [address, setAddress] = useState(editing?.address || ''),
    [radius, setRadius] = useState(editing?.radius || 300),
    [query, setQuery] = useState(''),
    [places, setPlaces] = useState<Place[]>([]),
    [busy, setBusy] = useState(false),
    [vibration, setVibration] = useState(editing?.vibration ?? true),
    [snooze, setSnooze] = useState(editing?.snoozeMinutes || 5),
    [sound, setSound] = useState(editing?.sound || 'default'),
    [locationError, setLocationError] = useState('');
  useEffect(() => {
    if (editing) {
      setPoint({latitude: editing.latitude, longitude: editing.longitude});
      setSelected(true);
      setRegion({
        ...initial,
        latitude: editing.latitude,
        longitude: editing.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      });
      return;
    }
    GeoWake.getCurrentLocation()
      .then((location) => {
        if (location) {
          setRegion({
            ...initial,
            ...location,
            latitudeDelta: 0.025,
            longitudeDelta: 0.025,
          });
        } else {
          setLocationError('No current location fix is available.');
        }
      })
      .catch((e: any) =>
        setLocationError(e.message || 'Current location is unavailable.'),
      );
  }, [editing]);
  const [coordinates, setCoordinates] = useState('');
  const revision = useRef(0);
  const search = (q: string) => {
    revision.current++;
    setQuery(q);
    setPlaces([]);
  };
  useEffect(() => {
    if (!GeoWake.placesConfigured || query.trim().length < 3) {
      return;
    }
    const current = revision.current;
    const timer = setTimeout(async () => {
      try {
        const results = await searchPlaces(query);
        if (revision.current === current) {
          setPlaces(results);
        }
      } catch (e: any) {
        if (revision.current === current) {
          Alert.alert('Place search unavailable', e.message);
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(
    () => () => {
      revision.current++;
    },
    [],
  );
  const select = async (p: Place) => {
    const current = ++revision.current;
    try {
      const d = await placeDetails(p.place_id);
      if (revision.current !== current) {
        return;
      }
      setPoint({latitude: d.latitude, longitude: d.longitude});
      setSelected(true);
      setRegion({...region, latitude: d.latitude, longitude: d.longitude});
      setAddress(d.address);
      setTitle(p.structured_formatting?.main_text || d.address);
      setPlaces([]);
      setQuery('');
    } catch (e: any) {
      if (revision.current === current) {
        Alert.alert('Could not load place', e.message);
      }
    }
  };
  const pin = (c: {latitude: number; longitude: number}) => {
    search('');
    setCoordinates('');
    setPoint(c);
    setSelected(true);
    setAddress(`${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}`);
    if (!title) {
      setTitle('Pinned destination');
    }
  };
  const chooseSound = async () => {
    try {
      const pickedSound = await GeoWake.pickAlarmSound(sound);
      if (pickedSound) {
        setSound(pickedSound);
      }
    } catch (e: any) {
      Alert.alert('Sound picker unavailable', e.message);
    }
  };
  const save = async () => {
    setBusy(true);
    try {
      const alarm = buildAlarm(
        {
          selected,
          title,
          address,
          latitude: point.latitude,
          longitude: point.longitude,
          radius,
          sound,
          vibration,
          snoozeMinutes: snooze,
        },
        editing,
      );
      await alarmRepository.save(alarm);
      onSaved();
    } catch (e: any) {
      Alert.alert('Unable to save alarm', e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={s.root}>
      <View style={s.nav}>
        <Pressable onPress={onBack}>
          <ArrowLeft color="#222" size={23} />
        </Pressable>
        <Text style={s.navTitle}>
          {editing ? 'Edit alarm' : 'New location alarm'}
        </Text>
        <View style={s.navSpacer} />
      </View>
      {GeoWake.placesConfigured && (
        <View style={s.searchWrap}>
          <Search color="#8A8998" size={19} />
          <TextInput
            value={query}
            onChangeText={search}
            placeholder="Search a destination"
            placeholderTextColor="#A5A4B1"
            style={s.search}
          />
        </View>
      )}
      {places.length > 0 && (
        <View style={s.results}>
          {places.slice(0, 5).map((p) => (
            <Pressable
              key={p.place_id}
              style={s.result}
              onPress={() => select(p)}
            >
              <MapPin color="#6D5DFB" size={17} />
              <View style={s.resultContent}>
                <Text style={s.resultTitle}>
                  {p.structured_formatting?.main_text || p.description}
                </Text>
                <Text style={s.resultSub}>
                  {p.structured_formatting?.secondary_text}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {GeoWake.mapsConfigured ? (
        <MapView
          style={s.map}
          region={region}
          onRegionChangeComplete={setRegion}
          onPress={(e: MapPressEvent) => pin(e.nativeEvent.coordinate)}
          showsUserLocation={showUserLocation}
          showsMyLocationButton={showUserLocation}
        >
          {selected && (
            <Marker coordinate={point} title={title || 'Destination'} />
          )}
          {selected && (
            <Circle
              center={point}
              radius={radius}
              strokeColor="#6D5DFB"
              fillColor="rgba(109,93,251,0.14)"
            />
          )}
        </MapView>
      ) : (
        <View style={s.result}>
          <TextInput
            style={s.search}
            accessibilityLabel="Latitude and longitude"
            value={coordinates}
            onChangeText={setCoordinates}
            placeholder="Latitude, longitude"
          />
          <Pressable
            style={s.chip}
            onPress={() => {
              const c = parseCoordinates(coordinates);
              if (!c) {
                Alert.alert(
                  'Enter latitude and longitude',
                  'Use decimal degrees, for example 13.0827, 80.2707.',
                );
                return;
              }
              pin(c);
            }}
          >
            <Text style={s.chipText}>Use coordinates</Text>
          </Pressable>
        </View>
      )}
      {GeoWake.mapsConfigured && locationError !== '' && (
        <Text style={s.locationError}>
          Current location unavailable. Search for a place or select a point on
          the map. ({locationError})
        </Text>
      )}
      <ScrollView style={s.panel} contentContainerStyle={s.panelContent}>
        <Text style={s.label}>DESTINATION NAME</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Office, Home, Central Station"
          style={s.input}
        />
        <Text style={s.label}>SELECTED LOCATION</Text>
        <Text style={s.address}>
          {address ||
            (GeoWake.mapsConfigured
              ? 'Tap anywhere on the map'
              : 'Map unavailable. Enter coordinates above.')}
        </Text>
        <Text style={s.label}>ARRIVAL RADIUS · {radius} METRES</Text>
        <View style={s.row}>
          {[100, 200, 300, 500, 1000].map((v) => (
            <Pressable
              key={v}
              onPress={() => setRadius(v)}
              style={[s.chip, radius === v && s.chipActive]}
            >
              <Text style={[s.chipText, radius === v && s.chipTextActive]}>
                {v}m
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.label}>SNOOZE DURATION</Text>
        <View style={s.row}>
          {[5, 10, 15].map((v) => (
            <Pressable
              key={v}
              onPress={() => setSnooze(v)}
              style={[s.chip, snooze === v && s.chipActive]}
            >
              <Text style={[s.chipText, snooze === v && s.chipTextActive]}>
                {v} min
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.label}>ALARM SOUND</Text>
        <Pressable style={s.soundButton} onPress={chooseSound}>
          <Volume2 color="#6D5DFB" size={18} />
          <Text style={s.soundText}>
            {sound === 'default' ? 'System alarm sound' : 'Custom alarm sound'}
          </Text>
          <Text style={s.soundChange}>Change</Text>
        </Pressable>
        {sound !== 'default' && (
          <Pressable onPress={() => setSound('default')}>
            <Text style={s.resetSound}>Use system default</Text>
          </Pressable>
        )}
        <Pressable style={s.option} onPress={() => setVibration(!vibration)}>
          <Text style={s.optionText}>Vibration</Text>
          <View style={[s.check, vibration && s.checkOn]}>
            {vibration && <Check color="#fff" size={14} />}
          </View>
        </Pressable>
        <Pressable style={s.save} onPress={save} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Check color="#fff" />
              <Text style={s.saveText}>
                {editing ? 'Save changes' : 'Create location alarm'}
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F8F8FC'},
  nav: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navTitle: {fontSize: 17, fontWeight: '800', color: '#222'},
  navSpacer: {width: 23},
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    zIndex: 4,
    borderWidth: 1,
    borderColor: '#ECECF2',
  },
  search: {flex: 1, marginLeft: 9, color: '#222'},
  results: {
    position: 'absolute',
    top: 105,
    left: 16,
    right: 16,
    zIndex: 9,
    backgroundColor: '#fff',
    borderRadius: 14,
    elevation: 8,
    paddingHorizontal: 12,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F5',
  },
  resultContent: {flex: 1},
  resultTitle: {fontWeight: '700', color: '#222'},
  resultSub: {fontSize: 11, color: '#888', marginTop: 3},
  map: {height: '40%'},
  locationError: {
    fontSize: 11,
    color: '#9A5522',
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  panel: {flex: 1, paddingHorizontal: 20, paddingTop: 17},
  panelContent: {paddingBottom: 25},
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#88889A',
    marginTop: 13,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ECECF2',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: '#222',
  },
  address: {fontSize: 13, color: '#55556A', paddingVertical: 5},
  row: {flexDirection: 'row', gap: 8, flexWrap: 'wrap'},
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E9E9F0',
  },
  chipActive: {backgroundColor: '#F0EEFF', borderColor: '#6D5DFB'},
  chipText: {fontSize: 12, color: '#666'},
  chipTextActive: {color: '#6D5DFB', fontWeight: '800'},
  soundButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ECECF2',
    borderRadius: 12,
  },
  soundText: {flex: 1, color: '#444', fontSize: 13, fontWeight: '600'},
  soundChange: {color: '#6D5DFB', fontWeight: '700', fontSize: 12},
  resetSound: {
    color: '#6D5DFB',
    fontSize: 12,
    fontWeight: '700',
    paddingTop: 8,
  },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECF2',
  },
  optionText: {fontWeight: '600', color: '#333'},
  check: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#CCC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {backgroundColor: '#6D5DFB', borderColor: '#6D5DFB'},
  save: {
    marginTop: 18,
    backgroundColor: '#6D5DFB',
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  saveText: {color: '#fff', fontWeight: '800'},
});
