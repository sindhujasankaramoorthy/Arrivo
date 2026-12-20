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
import {Keyboard, Linking, requireNativeComponent} from 'react-native';
import type {NativeSyntheticEvent, ViewProps} from 'react-native';
import {ArrowLeft, Search, MapPin, Check, Volume2} from 'lucide-react-native';
import {GeoWake} from '../native/GeoWake';
import {alarmRepository} from '../repositories/AlarmRepository';
import {searchPlaces} from '../services/places';
import type {LocationAlarm, Place} from '../types';

type Point = {latitude: number; longitude: number};
const initial = {latitude: 20, longitude: 0, zoom: 2};
const MapView = requireNativeComponent<
  ViewProps & {
    centerPoint: Point & {zoom: number};
    destination: (Point & {radius: number}) | null;
    userPoint: Point | null;
    onDestination: (event: NativeSyntheticEvent<Point>) => void;
  }
>('GeoWakeMap');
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
  const [region, setRegion] = useState(initial),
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

  const [userPoint, setUserPoint] = useState<Point | null>(null);
  const [searching, setSearching] = useState(false);
  const revision = useRef(0);
  const cancelSearch = React.useCallback(() => {
    revision.current++;
  }, []);
  useEffect(() => {
    let mounted = true;
    if (editing) {
      setRegion({
        latitude: editing.latitude,
        longitude: editing.longitude,
        zoom: 14,
      });
      setPoint({latitude: editing.latitude, longitude: editing.longitude});
    }
    if (showUserLocation) {
      GeoWake.getCurrentLocation()
        .then((location) => {
          if (!mounted) {
            return;
          }
          if (!location) {
            setLocationError('No current location fix.');
            return;
          }
          setUserPoint(location);
          if (!editing && !revision.current) {
            setRegion({...location, zoom: 14});
          }
        })
        .catch(() => {
          if (mounted) {
            setLocationError('Location unavailable.');
          }
        });
    }
    return () => {
      mounted = false;
      cancelSearch();
    };
  }, [editing, showUserLocation, cancelSearch]);

  const search = (q: string) => {
    revision.current++;
    setQuery(q);
    setPlaces([]);
    setSearching(false);
  };
  const pin = (c: Point, label?: string, center = false) => {
    Keyboard.dismiss();
    search('');
    setPoint(c);
    setSelected(true);
    if (center) {
      setRegion({...c, zoom: 14});
    }
    setAddress(label || c.latitude.toFixed(5) + ', ' + c.longitude.toFixed(5));
    if (label) {
      setTitle(label.split(',')[0].trim() || label);
    } else if (!title) {
      setTitle('Pinned destination');
    }
  };
  const submit = async () => {
    Keyboard.dismiss();
    if (searching || !query.trim()) {
      return;
    }
    const coordinates = parseCoordinates(query);
    if (coordinates) {
      pin(coordinates, undefined, true);
      return;
    }
    if (/^[\d+.,\s-]+$/.test(query) && query.includes(',')) {
      Alert.alert(
        'Check coordinates',
        'Use latitude from -90 to 90 and longitude from -180 to 180.',
      );
      return;
    }
    const current = ++revision.current;
    setSearching(true);
    try {
      const results = await searchPlaces(query);
      if (current !== revision.current) {
        return;
      }
      setPlaces(results);
      if (!results.length) {
        Alert.alert(
          'No matches',
          'Include the city, tap the map or enter coordinates.',
        );
      }
    } catch (e: any) {
      if (current === revision.current) {
        Alert.alert('Search unavailable', e.message);
      }
    } finally {
      if (current === revision.current) {
        setSearching(false);
      }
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

      <View style={s.searchWrap}>
        <TextInput
          value={query}
          onChangeText={search}
          placeholder="Place or latitude, longitude"
          placeholderTextColor="#767687"
          style={s.search}
          onSubmitEditing={submit}
          returnKeyType="search"
          maxLength={200}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search destination"
          hitSlop={10}
          onPress={submit}
          disabled={searching}
        >
          {searching ? (
            <ActivityIndicator />
          ) : (
            <Search color="#6D5DFB" size={22} />
          )}
        </Pressable>
      </View>
      {places.length > 0 && (
        <ScrollView style={s.results} keyboardShouldPersistTaps="handled">
          {places.map((p, i) => (
            <Pressable
              key={String(i)}
              style={s.result}
              onPress={() =>
                pin(
                  {latitude: p.latitude, longitude: p.longitude},
                  p.description,
                  true,
                )
              }
            >
              <MapPin color="#6D5DFB" size={17} />
              <Text numberOfLines={2} style={[s.resultContent, s.resultTitle]}>
                {p.description}
              </Text>
            </Pressable>
          ))}
          <Pressable style={s.result} onPress={() => setPlaces([])}>
            <Text style={s.resultTitle}>Close results</Text>
          </Pressable>
        </ScrollView>
      )}
      <MapView
        style={s.map}
        centerPoint={region}
        userPoint={userPoint}
        destination={selected ? {...point, radius} : null}
        onDestination={(e) =>
          pin({
            latitude: e.nativeEvent.latitude,
            longitude: e.nativeEvent.longitude,
          })
        }
      />
      <View style={s.mapBar}>
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            Linking.openURL('https://www.openstreetmap.org/copyright').catch(
              () =>
                Alert.alert('OpenStreetMap', 'www.openstreetmap.org/copyright'),
            )
          }
        >
          <Text style={s.credit}>{'\u00A9 OpenStreetMap contributors'}</Text>
        </Pressable>
        {userPoint && (
          <Pressable
            hitSlop={6}
            onPress={() => setRegion({...userPoint, zoom: 15})}
          >
            <Text style={s.credit}>My location</Text>
          </Pressable>
        )}
      </View>
      {locationError !== '' && (
        <Text style={s.locationError}>{locationError}</Text>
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
          {address || 'Tap the map or search for a destination'}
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
    maxHeight: '36%',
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
  map: {height: '35%'},
  mapBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  credit: {fontSize: 12, color: '#4336A6', textDecorationLine: 'underline'},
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
