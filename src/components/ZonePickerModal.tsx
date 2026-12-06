import { AppIcon } from './AppIcon';
import * as Location from 'expo-location';
import MexicoMap from '@svg-maps/mexico';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MEXICO_CITIES_BY_STATE } from '../data/mexicoCities';
import type { HomeZone } from '../lib/diaryService';
import type { MexicoStateLocation } from '../types/diary';

interface ZonePickerModalProps {
  visible: boolean;
  currentZone: HomeZone | null;
  onClose: () => void;
  onSelectZone: (zone: HomeZone) => Promise<void> | void;
}

const STATES = MexicoMap.locations as MexicoStateLocation[];

export function ZonePickerModal({
  visible,
  currentZone,
  onClose,
  onSelectZone,
}: ZonePickerModalProps) {
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const allCities = useMemo(() => {
    const list: { cityName: string; stateName: string; isPM: boolean }[] = [];
    for (const st of STATES) {
      const cities = MEXICO_CITIES_BY_STATE[st.id] ?? [];
      for (const c of cities) {
        list.push({ cityName: c.name, stateName: st.name, isPM: c.isPuebloMagico });
      }
    }
    return list;
  }, []);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCities.slice(0, 18);
    return allCities
      .filter(
        (item) =>
          item.cityName.toLowerCase().includes(q) ||
          item.stateName.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [allCities, query]);

  const handleUseCurrentLocation = async () => {
    setError('');
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permiso de ubicación denegado. Puedes elegir tu ciudad a mano.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;

      let cityName = '';
      let stateName = '';

      if (Platform.OS !== 'web') {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        const place = places[0];
        if (place) {
          cityName = place.city || place.subregion || place.district || '';
          stateName = place.region || '';
        }
      }

      // Fallback (especialmente útil en Web o si reverseGeocodeAsync no devuelve ciudad)
      if (!cityName) {
        const resp = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=es`
        );
        const data = (await resp.json()) as {
          address?: {
            city?: string;
            town?: string;
            village?: string;
            municipality?: string;
            state?: string;
          };
        };
        const addr = data.address;
        if (addr) {
          cityName =
            addr.city || addr.town || addr.village || addr.municipality || '';
          stateName = addr.state || '';
        }
      }

      if (!cityName) {
        setError('No pudimos detectar tu ciudad. Elígela o escríbela abajo.');
        return;
      }

      await onSelectZone({ cityName, stateName: stateName || undefined });
      onClose();
    } catch {
      setError('No se pudo obtener tu ubicación actual. Elígela a mano.');
    } finally {
      setLocating(false);
    }
  };

  const handlePickManual = async (zone: HomeZone) => {
    setError('');
    await onSelectZone(zone);
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Elegir zona</Text>
              <Text style={styles.subtitle}>
                {currentZone
                  ? `Actual: ${currentZone.cityName}${currentZone.stateName ? `, ${currentZone.stateName}` : ''}`
                  : 'Ancla tu ciudad o punto de partida'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <AppIcon name="close" size={18} color="#22252A" />
            </Pressable>
          </View>

          {/* Opción 1: Ubicación actual */}
          <Pressable
            style={styles.gpsBtn}
            onPress={handleUseCurrentLocation}
            disabled={locating}
          >
            <View style={styles.gpsIconCircle}>
              {locating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppIcon name="locate" size={18} color="#FFFFFF" />
              )}
            </View>
            <View style={styles.gpsTextCol}>
              <Text style={styles.gpsTitle}>
                {locating ? 'Detectando tu ciudad...' : 'Usar ubicación actual'}
              </Text>
              <Text style={styles.gpsSub}>Toma tu ciudad automáticamente por GPS</Text>
            </View>
            <AppIcon name="chevron-forward" size={18} color="#4F3D8A" />
          </Pressable>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Opción 2: Elegir a mano */}
          <Text style={styles.sectionLabel}>O elige tu ciudad a mano</Text>
          <View style={styles.searchBox}>
            <AppIcon name="search" size={17} color="#8B92A5" />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Escribe tu ciudad o Pueblo Mágico..."
              placeholderTextColor="#9BA0AA"
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <AppIcon name="close-circle" size={17} color="#9BA0AA" />
              </Pressable>
            )}
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {query.trim().length >= 2 && (
              <Pressable
                style={styles.customRow}
                onPress={() => handlePickManual({ cityName: query.trim() })}
              >
                <AppIcon name="location" size={16} color="#2F54B8" />
                <Text style={styles.customRowText}>
                  {`Anclar "${query.trim()}"`}
                </Text>
              </Pressable>
            )}

            {filteredCities.map((item) => (
              <Pressable
                key={`${item.stateName}-${item.cityName}`}
                style={styles.cityRow}
                onPress={() =>
                  handlePickManual({
                    cityName: item.cityName,
                    stateName: item.stateName,
                  })
                }
              >
                <View style={styles.cityRowLeft}>
                  <AppIcon
                    name={item.isPM ? 'star' : 'location'}
                    size={15}
                    color={item.isPM ? '#D99B26' : '#6A7185'}
                  />
                  <Text style={styles.cityName}>{item.cityName}</Text>
                </View>
                <Text style={styles.stateName}>{item.stateName}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(25, 29, 43, 0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FBF9F6',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 24,
    maxHeight: '82%',
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DCD6CE',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#191D2B',
  },
  subtitle: {
    fontSize: 12,
    color: '#6A7185',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#EDE8FA',
    borderWidth: 1,
    borderColor: '#C5B4F8',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
  },
  gpsIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#7C69EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsTextCol: {
    flex: 1,
  },
  gpsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2B2154',
  },
  gpsSub: {
    fontSize: 11.5,
    color: '#5F5489',
    marginTop: 1,
  },
  errorText: {
    fontSize: 12,
    color: '#B5384A',
    fontWeight: '600',
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#6A7185',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#191D2B',
    paddingVertical: 0,
  },
  list: {
    maxHeight: 280,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E8EEFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 6,
  },
  customRowText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#2F54B8',
  },
  cityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  cityRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cityName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#191D2B',
  },
  stateName: {
    fontSize: 12,
    color: '#6A7185',
    fontWeight: '600',
  },
});
