import { AppIcon } from './src/components/AppIcon';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import MexicoMap from '@svg-maps/mexico';
import { MEXICO_CITIES_BY_STATE } from './src/data/mexicoCities';
import { StateDetailModal } from './src/components/StateDetailModal';
import { ZonePickerModal } from './src/components/ZonePickerModal';
import type { CityMemory, CityRegion, MexicoStateLocation } from './src/types/diary';
import {
  loadCustomCities,
  loadMemories,
  saveCustomCities,
  saveMemories,
} from './src/utils/storage';
import { PASTEL_ZONE_PALETTE } from './src/utils/svgBbox';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AuthScreen } from './src/screens/AuthScreen';
import {
  compressPhotoToDataUri,
  deleteMemoryRemote,
  saveMemoryRemote,
  savePlaceRemote,
  watchMemories,
  watchPlaces,
  type HomeZone,
  type UserGender,
} from './src/lib/diaryService';

const AVATAR_MALE = require('./assets/avatar-male.jpg');
const AVATAR_FEMALE = require('./assets/avatar-female.jpg');

const MEXICO_STATES = MexicoMap.locations as MexicoStateLocation[];
const MAP_ASPECT_RATIO = 498 / 793;

const ANDROID_TOP_PAD =
  Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 28) + 10 : 8;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

type ActiveView = 'mapa';

interface MainAppProps {
  uid: string | null;
  userName: string;
  gender: UserGender;
  homeZone: HomeZone | null;
  diaryId: string | null;
  onUpdateHomeZone: (zone: HomeZone) => Promise<void> | void;
  onLogOut?: () => void;
}

function MainApp({
  uid,
  userName,
  gender,
  homeZone,
  diaryId,
  onUpdateHomeZone,
  onLogOut,
}: MainAppProps) {
  const { width: screenWidth } = useWindowDimensions();
  const [memories, setMemories] = useState<Record<string, CityMemory>>({});
  const [customCities, setCustomCities] = useState<Record<string, CityRegion[]>>({});
  const [selectedState, setSelectedState] = useState<MexicoStateLocation | null>(null);
  const [zonePickerOpen, setZonePickerOpen] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>('mapa');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (diaryId) {
      const offMemories = watchMemories(diaryId, setMemories);
      const offPlaces = watchPlaces(diaryId, setCustomCities);
      return () => {
        offMemories();
        offPlaces();
      };
    }
    (async () => {
      const [loadedMemories, loadedCustom] = await Promise.all([
        loadMemories(),
        loadCustomCities(),
      ]);
      setMemories(loadedMemories);
      setCustomCities(loadedCustom);
    })();
  }, [diaryId]);

  const getCitiesForState = (stateId: string): CityRegion[] => {
    const base = MEXICO_CITIES_BY_STATE[stateId] ?? [];
    const custom = customCities[stateId] ?? [];
    return [...base, ...custom];
  };

  const stateMemoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(memories).forEach((mem) => {
      counts[mem.stateId] = (counts[mem.stateId] ?? 0) + 1;
    });
    return counts;
  }, [memories]);

  const visitedStatesCount = useMemo(
    () => Object.keys(stateMemoryCounts).filter((k) => stateMemoryCounts[k] > 0).length,
    [stateMemoryCounts]
  );

  const totalMemoriesCount = Object.keys(memories).length;

  // Estadísticas dinámicas de viaje para las 3 tarjetas superiores
  const estimatedKm = useMemo(() => {
    const list = Object.values(memories);
    let total = 0;
    for (const m of list) {
      const parsed = m.distanceKm ? parseFloat(m.distanceKm.replace(/[^\d.]/g, '')) : NaN;
      total += Number.isFinite(parsed) && parsed > 0 ? parsed : 240;
    }
    return Math.round(total);
  }, [memories]);
  const totalMinutes = totalMemoriesCount * 195;
  const travelHours = Math.floor(totalMinutes / 60);
  const travelMins = totalMinutes % 60;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      state: MexicoStateLocation;
      matchedCity?: string;
    }> = [];

    for (const st of MEXICO_STATES) {
      if (st.name.toLowerCase().includes(q)) {
        results.push({ state: st });
        continue;
      }
      const cities = getCitiesForState(st.id);
      const cityMatch = cities.find((c) => c.name.toLowerCase().includes(q));
      if (cityMatch) {
        results.push({ state: st, matchedCity: cityMatch.name });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, customCities]);

  const handleSaveMemory = async (memory: CityMemory) => {
    if (diaryId && uid) {
      try {
        const photoUri = memory.photoUri.startsWith('data:')
          ? memory.photoUri
          : await compressPhotoToDataUri(memory.photoUri);
        await saveMemoryRemote(diaryId, uid, { ...memory, photoUri });
      } catch {
        Alert.alert('No se pudo guardar', 'Revisa tu conexión e intenta de nuevo.');
      }
      return;
    }
    setMemories((prev) => {
      const next = { ...prev, [memory.cityId]: memory };
      saveMemories(next);
      return next;
    });
  };

  const handleDeleteMemory = (cityId: string) => {
    if (diaryId) {
      deleteMemoryRemote(diaryId, cityId).catch(() =>
        Alert.alert('No se pudo eliminar', 'Revisa tu conexión.')
      );
      return;
    }
    setMemories((prev) => {
      const next = { ...prev };
      delete next[cityId];
      saveMemories(next);
      return next;
    });
  };

  const handleAddCustomCity = (stateId: string, city: CityRegion) => {
    if (diaryId) {
      savePlaceRemote(diaryId, stateId, city).catch(() =>
        Alert.alert('No se pudo agregar', 'Revisa tu conexión.')
      );
      return;
    }
    setCustomCities((prev) => {
      const next = {
        ...prev,
        [stateId]: [...(prev[stateId] ?? []), city],
      };
      saveCustomCities(next);
      return next;
    });
  };

  const handleLogOutPress = () => {
    if (!onLogOut) return;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm('¿Quieres cerrar sesión?')) {
        onLogOut();
      }
      return;
    }
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: onLogOut },
    ]);
  };

  // Ajuste exacto para que el mapa de México quepa completo sin recortarse en zoom 1×
  const cardInnerWidth = Math.max(280, screenWidth - 44);
  const mapWidth = cardInnerWidth * zoom;
  const mapHeight = mapWidth * MAP_ASPECT_RATIO;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      {/* Fondo superior estilo pastel/glass */}
      <View style={styles.heroSection}>
        {/* Barra superior de acciones */}
        <View style={styles.topActionRow}>
          <View style={styles.statesCounterPill}>
            <AppIcon name="compass" size={14} color="#2F54B8" />
            <Text style={styles.statesCounterText}>
              {visitedStatesCount}/32 estados
            </Text>
          </View>
          <View style={styles.topIconsRow}>
            <Pressable
              style={styles.circleIconBtn}
              onPress={() => setSearchOpen((prev) => !prev)}
              hitSlop={8}
            >
              <AppIcon name="search" size={17} color="#2B3040" />
            </Pressable>
            {onLogOut && (
              <Pressable
                style={styles.circleIconBtn}
                onPress={handleLogOutPress}
                hitSlop={8}
              >
                <AppIcon name="log-out" size={17} color="#2B3040" />
              </Pressable>
            )}
          </View>
        </View>

        {/* Saludo + Zona anclada + Avatar */}
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextCol}>
            <Text style={styles.greetingSub}>{getGreeting()}</Text>
            <Text style={styles.greetingTitle}>
              Hola, {userName || 'Viajero'}
            </Text>
            <Pressable
              style={styles.zonePill}
              onPress={() => setZonePickerOpen(true)}
              hitSlop={4}
            >
              <AppIcon name="location" size={13} color="#2F54B8" />
              <Text style={styles.zonePillText} numberOfLines={1}>
                {homeZone ? homeZone.cityName : 'Elegir zona'}
              </Text>
              <AppIcon name="chevron-down" size={12} color="#6A7185" />
            </Pressable>
            <Text style={styles.greetingDesc}>
              Explora México y guarda tus recuerdos en cada Pueblo Mágico.
            </Text>
          </View>

          <View style={styles.avatarRing}>
            <Image
              source={gender === 'female' ? AVATAR_FEMALE : AVATAR_MALE}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          </View>
        </View>

        {/* 3 Tarjetas de resumen estilo pastel */}
        <View style={styles.statsCardsRow}>
          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#9E8DF2' }]}>
              <AppIcon name="navigate" size={14} color="#FFFFFF" />
            </View>
            <Text style={styles.statValue}>{estimatedKm} km</Text>
            <Text style={styles.statLabel}>Km recorridos</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#6C98F5' }]}>
              <AppIcon name="time" size={15} color="#FFFFFF" />
            </View>
            <Text style={styles.statValue}>
              {travelHours}h {travelMins}m
            </Text>
            <Text style={styles.statLabel}>Horas de viaje</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#F28C7D' }]}>
              <AppIcon name="star" size={14} color="#FFFFFF" />
            </View>
            <Text style={styles.statValue}>{totalMemoriesCount}</Text>
            <Text style={styles.statLabel}>Pueblos visitados</Text>
          </View>
        </View>
      </View>

      {/* Barra de vistas (ícono blanco minimalista) */}
      <View style={styles.viewsBar}>
        <Pressable
          style={[
            styles.viewTab,
            activeView === 'mapa' && styles.viewTabActive,
          ]}
          onPress={() => setActiveView('mapa')}
        >
          <AppIcon name="map" size={15} color="#FFFFFF" />
          <Text style={styles.viewTabText}>MAPA</Text>
        </Pressable>
      </View>

      {/* Buscador desplegable */}
      {searchOpen && (
        <View style={styles.searchArea}>
          <View style={styles.searchWrap}>
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Buscar estado o Pueblo Mágico (ej. Tequila, Xilitla)..."
              placeholderTextColor="#9BA0AA"
              autoFocus
            />
            {searchQuery.length > 0 && (
              <Pressable
                style={styles.clearSearchBtn}
                onPress={() => setSearchQuery('')}
                hitSlop={8}
              >
                <Text style={styles.clearSearchText}>✕</Text>
              </Pressable>
            )}
          </View>

          {searchResults.length > 0 && (
            <View style={styles.searchDropdown}>
              {searchResults.map(({ state, matchedCity }) => (
                <Pressable
                  key={`${state.id}-${matchedCity ?? 'state'}`}
                  style={styles.searchResultRow}
                  onPress={() => {
                    setSelectedState(state);
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                >
                  <Text style={styles.searchResultTitle}>{state.name}</Text>
                  {matchedCity ? (
                    <Text style={styles.searchResultSub}>★ {matchedCity}</Text>
                  ) : (
                    <Text style={styles.searchResultSub}>Abrir zonas</Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Mapa de México (puros trazos + relleno pastel al visitar) */}
      <View style={styles.mapContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mapScrollInner}
          bounces={false}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.mapScrollInner}
            bounces={false}
          >
            <Svg
              width={mapWidth}
              height={mapHeight}
              viewBox={MexicoMap.viewBox}
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Fondo de océano/atlas minimalista + retícula sutil */}
              <Rect x={0} y={0} width={793} height={498} fill="#F3F7FC" />
              {[120, 240, 360].map((y) => (
                <Line
                  key={`lat-${y}`}
                  x1={0}
                  y1={y}
                  x2={793}
                  y2={y}
                  stroke="#E3EAF4"
                  strokeWidth={0.8}
                  strokeDasharray="4 6"
                />
              ))}
              {[160, 320, 480, 640].map((x) => (
                <Line
                  key={`lon-${x}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={498}
                  stroke="#E3EAF4"
                  strokeWidth={0.8}
                  strokeDasharray="4 6"
                />
              ))}

              {/* Sombra suave estilo papel recortado */}
              <G transform="translate(3, 4)" opacity={0.55}>
                {MEXICO_STATES.map((state) => (
                  <Path
                    key={`shadow-${state.id}`}
                    d={state.path}
                    fill="#D8E1F0"
                    stroke="none"
                  />
                ))}
              </G>

              {/* Estados de México */}
              {MEXICO_STATES.map((state, idx) => {
                const count = stateMemoryCounts[state.id] ?? 0;
                const isSelected = selectedState?.id === state.id;
                const pastel = PASTEL_ZONE_PALETTE[idx % PASTEL_ZONE_PALETTE.length];

                return (
                  <Path
                    key={state.id}
                    d={state.path}
                    fill={
                      isSelected
                        ? '#FADFD1'
                        : count > 0
                          ? pastel.fill
                          : '#FCFBF8'
                    }
                    stroke={count > 0 ? '#2B3040' : '#8590A6'}
                    strokeWidth={count > 0 ? 1.3 : 0.85}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    onPress={() => setSelectedState(state)}
                  />
                );
              })}

              {/* Brújula minimalista */}
              <G transform="translate(48, 430)" opacity={0.7}>
                <Line x1={0} y1={-16} x2={0} y2={16} stroke="#7A859E" strokeWidth={1.2} />
                <Line x1={-12} y1={0} x2={12} y2={0} stroke="#7A859E" strokeWidth={1.2} />
                <Path d="M 0 -18 L -4 -6 L 4 -6 Z" fill="#2F54B8" />
                <SvgText
                  x={0}
                  y={-22}
                  fontSize={10}
                  fontWeight="800"
                  fill="#2F54B8"
                  textAnchor="middle"
                >
                  N
                </SvgText>
              </G>
            </Svg>
          </ScrollView>
        </ScrollView>

        {/* Controles de zoom */}
        <View style={styles.zoomControls}>
          <Pressable
            style={styles.zoomBtn}
            onPress={() => setZoom((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
          >
            <Text style={styles.zoomBtnText}>+</Text>
          </Pressable>
          <Pressable
            style={styles.zoomBtn}
            onPress={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
          >
            <Text style={styles.zoomBtnText}>−</Text>
          </Pressable>
          {zoom > 1 && (
            <Pressable style={styles.zoomResetBtn} onPress={() => setZoom(1)}>
              <Text style={styles.zoomResetText}>1×</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.mapTip} pointerEvents="none">
          <Text style={styles.mapTipText}>
            Toca un estado para ver sus zonas de Pueblos Mágicos
          </Text>
        </View>
      </View>

      {/* Acceso rápido a estados */}
      <View style={styles.quickStatesSection}>
        <Text style={styles.quickStatesLabel}>Explorar por estado</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickStatesRow}
        >
          {MEXICO_STATES.map((st, idx) => {
            const count = stateMemoryCounts[st.id] ?? 0;
            const pastel = PASTEL_ZONE_PALETTE[idx % PASTEL_ZONE_PALETTE.length];
            return (
              <Pressable
                key={st.id}
                style={[
                  styles.statePill,
                  count > 0 && {
                    backgroundColor: pastel.fill,
                    borderColor: pastel.stroke,
                  },
                ]}
                onPress={() => setSelectedState(st)}
              >
                <Text
                  style={[
                    styles.statePillText,
                    count > 0 && { color: pastel.badgeText },
                  ]}
                >
                  {st.name}
                  {count > 0 ? ` · ${count}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Vista del Estado seleccionado */}
      <StateDetailModal
        visible={Boolean(selectedState)}
        state={selectedState}
        cities={selectedState ? getCitiesForState(selectedState.id) : []}
        memories={memories}
        onClose={() => setSelectedState(null)}
        onSaveMemory={handleSaveMemory}
        onDeleteMemory={handleDeleteMemory}
        onAddCustomCity={handleAddCustomCity}
      />

      {/* Selector de zona/ciudad anclada */}
      <ZonePickerModal
        visible={zonePickerOpen}
        currentZone={homeZone}
        onClose={() => setZonePickerOpen(false)}
        onSelectZone={onUpdateHomeZone}
      />
    </SafeAreaView>
  );
}

function Root() {
  const {
    configured,
    loading,
    user,
    diaryId,
    firstName,
    gender,
    homeZone,
    updateHomeZone,
    logOut,
  } = useAuth();
  const [localZone, setLocalZone] = useState<HomeZone | null>(null);

  // Sin Firebase configurado la app funciona en modo local (solo en este dispositivo)
  if (!configured) {
    return (
      <MainApp
        uid={null}
        userName=""
        gender="male"
        homeZone={localZone}
        diaryId={null}
        onUpdateHomeZone={setLocalZone}
      />
    );
  }
  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color="#7C69EF" />
      </View>
    );
  }
  if (!user) return <AuthScreen />;
  return (
    <MainApp
      uid={user.uid}
      userName={firstName}
      gender={gender}
      homeZone={homeZone}
      diaryId={diaryId ?? user.uid}
      onUpdateHomeZone={updateHomeZone}
      onLogOut={logOut}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF0FC',
  },
  container: {
    flex: 1,
    backgroundColor: '#F4F5FB',
  },
  heroSection: {
    paddingTop: ANDROID_TOP_PAD,
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#EEF0FC',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statesCounterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E4E7F5',
  },
  statesCounterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2B3040',
  },
  topIconsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  circleIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    position: 'relative',
  },
  circleIconText: {
    fontSize: 15,
  },
  notifDot: {
    position: 'absolute',
    top: 6,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6C63FF',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  greetingTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  greetingSub: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6A7185',
  },
  greetingTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: '#191D2B',
    marginTop: 1,
  },
  greetingDesc: {
    fontSize: 12,
    color: '#6A7185',
    marginTop: 4,
    lineHeight: 17,
  },
  zonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: '#DCE2F5',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  zonePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2F54B8',
    maxWidth: 180,
  },
  viewsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
  },
  viewTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#9AA3BC',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  viewTabActive: {
    backgroundColor: '#2F54B8',
  },
  viewTabText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#C5CEFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  statsCardsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 20,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    shadowColor: '#5B6488',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  statIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statIcon: {
    fontSize: 15,
    color: '#FFFFFF',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#191D2B',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6A7185',
    marginTop: 2,
  },
  searchArea: {
    marginTop: 8,
  },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 6,
    position: 'relative',
    justifyContent: 'center',
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    paddingRight: 36,
    fontSize: 13,
    color: '#191D2B',
  },
  clearSearchBtn: {
    position: 'absolute',
    right: 12,
  },
  clearSearchText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6A7185',
  },
  searchDropdown: {
    marginHorizontal: 16,
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E7F5',
    overflow: 'hidden',
  },
  searchResultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F4FA',
  },
  searchResultTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#191D2B',
  },
  searchResultSub: {
    fontSize: 12,
    color: '#7C69EF',
    fontWeight: '700',
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 14,
    marginTop: 8,
    marginBottom: 6,
    backgroundColor: '#F3F7FC',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#E2E8F4',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#5B6488',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  mapScrollInner: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  zoomControls: {
    position: 'absolute',
    right: 12,
    top: 12,
    gap: 6,
  },
  zoomBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#191D2B',
  },
  zoomResetBtn: {
    width: 34,
    height: 26,
    borderRadius: 10,
    backgroundColor: '#191D2B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomResetText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mapTip: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    backgroundColor: 'rgba(25, 29, 43, 0.78)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mapTipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  quickStatesSection: {
    paddingTop: 4,
    paddingBottom: 14,
  },
  quickStatesLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#6A7185',
    paddingHorizontal: 16,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  quickStatesRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  statePill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E7F5',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  statePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#191D2B',
  },
});
