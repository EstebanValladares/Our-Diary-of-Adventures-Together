import React, { useMemo, useRef, useState } from 'react';
import {
  Image,
  Modal,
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
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Image as SvgImage,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import type { CityMemory, CityRegion, MexicoStateLocation } from '../types/diary';
import {
  computeVoronoiZones,
  getSvgPathBbox,
  PASTEL_ZONE_PALETTE,
} from '../utils/svgBbox';
import { AppIcon } from './AppIcon';
import { CityPhotoModal } from './CityPhotoModal';

interface StateDetailModalProps {
  visible: boolean;
  state: MexicoStateLocation | null;
  cities: CityRegion[];
  memories: Record<string, CityMemory>;
  onClose: () => void;
  onSaveMemory: (memory: CityMemory) => void;
  onDeleteMemory: (cityId: string) => void;
  onAddCustomCity: (stateId: string, city: CityRegion) => void;
}

const TREE_SPOTS: readonly [number, number, number][] = [
  [0.08, 0.14, 1.0],
  [0.16, 0.08, 0.8],
  [0.88, 0.12, 1.1],
  [0.92, 0.24, 0.85],
  [0.1, 0.84, 1.05],
  [0.2, 0.9, 0.8],
  [0.86, 0.86, 1.0],
  [0.78, 0.92, 0.75],
  [0.06, 0.48, 0.9],
  [0.94, 0.54, 0.95],
];

export function StateDetailModal({
  visible,
  state,
  cities,
  memories,
  onClose,
  onSaveMemory,
  onDeleteMemory,
  onAddCustomCity,
}: StateDetailModalProps) {
  const { height: screenHeight } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [selectedCity, setSelectedCity] = useState<CityRegion | null>(null);
  const [inspectedCityId, setInspectedCityId] = useState<string | null>(null);
  const [showAddCity, setShowAddCity] = useState(false);
  const [newCityName, setNewCityName] = useState('');
  const [newCityIsPM, setNewCityIsPM] = useState(true);

  const bbox = useMemo(() => {
    if (!state) return null;
    return getSvgPathBbox(state.path);
  }, [state]);

  const zones = useMemo(() => {
    if (!bbox || cities.length === 0) return [];
    const seeds = cities.map((c) => ({
      x: bbox.minX + bbox.width * c.rx,
      y: bbox.minY + bbox.height * c.ry,
    }));
    const expanded = {
      ...bbox,
      minX: bbox.minX - bbox.width * 0.1,
      minY: bbox.minY - bbox.height * 0.1,
      maxX: bbox.maxX + bbox.width * 0.1,
      maxY: bbox.maxY + bbox.height * 0.1,
      width: bbox.width * 1.2,
      height: bbox.height * 1.2,
    };
    return computeVoronoiZones(seeds, expanded);
  }, [bbox, cities]);

  const topThreePlaces = useMemo(() => {
    const score = (c: CityRegion) => {
      const mem = memories[c.id];
      if (mem?.isFavorite) return 3;
      if (mem?.photoUri) return 2;
      if (c.isPuebloMagico) return 1;
      return 0;
    };
    return [...cities].sort((a, b) => score(b) - score(a)).slice(0, 3);
  }, [cities, memories]);

  const inspectedCity = useMemo(() => {
    if (!inspectedCityId) return null;
    return topThreePlaces.find((c) => c.id === inspectedCityId) ?? null;
  }, [inspectedCityId, topThreePlaces]);

  const otherStarredCount = useMemo(() => {
    return cities.filter(
      (c) => c.id !== selectedCity?.id && Boolean(memories[c.id]?.isFavorite)
    ).length;
  }, [cities, memories, selectedCity]);

  if (!state || !bbox) return null;

  const pad = Math.max(bbox.width, bbox.height) * 0.1;
  const vbMinX = bbox.minX - pad;
  const vbMinY = bbox.minY - pad;
  const vbWidth = bbox.width + pad * 2;
  const vbHeight = bbox.height + pad * 2;

  const stateStrokeWidth = Math.max(vbWidth, vbHeight) * 0.008;
  const zoneStrokeWidth = Math.max(vbWidth, vbHeight) * 0.0042;
  const fontSize = Math.max(vbWidth, vbHeight) * 0.031;
  const dotRadius = Math.max(vbWidth, vbHeight) * 0.011;
  const treeScale = Math.max(vbWidth, vbHeight) * 0.028;

  // Tamaño de mini-foto flotante para zonas visitadas (estilo Island Map)
  const thumbW = Math.max(vbWidth, vbHeight) * 0.135;
  const thumbH = thumbW * 0.72;
  const thumbR = thumbW * 0.16;

  const visitedCount = cities.filter((c) => Boolean(memories[c.id]?.photoUri)).length;
  const pmVisitedCount = cities.filter((c) => c.isPuebloMagico && Boolean(memories[c.id])).length;
  const pmTotalCount = cities.filter((c) => c.isPuebloMagico).length;

  const selectedCityIndex = selectedCity
    ? cities.findIndex((c) => c.id === selectedCity.id)
    : -1;
  const selectedZone = selectedCityIndex >= 0 ? zones[selectedCityIndex] : undefined;
  const selectedPastel =
    selectedCityIndex >= 0
      ? PASTEL_ZONE_PALETTE[selectedCityIndex % PASTEL_ZONE_PALETTE.length]
      : PASTEL_ZONE_PALETTE[0];

  const handleCreateCustomCity = () => {
    const trimmed = newCityName.trim();
    if (!trimmed) return;
    const idx = cities.length;
    const rx = 0.32 + ((idx * 17) % 36) / 100;
    const ry = 0.32 + ((idx * 23) % 36) / 100;
    const customCity: CityRegion = {
      id: `${state.id}-custom-${Date.now()}`,
      name: trimmed,
      isPuebloMagico: newCityIsPM,
      rx,
      ry,
      shapeIndex: idx % 12,
      isCustom: true,
    };
    onAddCustomCity(state.id, customCity);
    setNewCityName('');
    setShowAddCity(false);
    setSelectedCity(customCity);
  };

  const mapCardHeight = Math.max(255, Math.min(340, screenHeight * 0.43));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        {/* Header minimalista */}
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.iconCircleBtn} hitSlop={8}>
            <AppIcon name="arrow-back" size={18} color="#191D2B" />
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={styles.stateTitle} numberOfLines={1}>
              {state.name}
            </Text>
            <Text style={styles.stateStats}>
              {visitedCount}/{cities.length} zonas · {pmVisitedCount}/{pmTotalCount} Pueblos Mágicos
            </Text>
          </View>

          <Pressable
            onPress={() => setShowAddCity((prev) => !prev)}
            style={[styles.iconCircleBtn, styles.addCircleBtn]}
            hitSlop={8}
          >
            <AppIcon name="plus" size={18} color="#2A6B4B" />
          </Pressable>
        </View>

        {showAddCity && (
          <View style={styles.addCityBar}>
            <TextInput
              style={styles.addCityInput}
              value={newCityName}
              onChangeText={setNewCityName}
              placeholder="Nombre de la ciudad o Pueblo Mágico..."
              placeholderTextColor="#9BA0AA"
            />
            <Pressable
              style={[styles.pmToggle, newCityIsPM && styles.pmToggleActive]}
              onPress={() => setNewCityIsPM((v) => !v)}
            >
              <Text style={[styles.pmToggleText, newCityIsPM && styles.pmToggleTextActive]}>
                ★ PM
              </Text>
            </Pressable>
            <Pressable style={styles.addCityConfirm} onPress={handleCreateCustomCity}>
              <Text style={styles.addCityConfirmText}>Crear</Text>
            </Pressable>
          </View>
        )}

        <ScrollView
          ref={scrollRef}
          style={styles.pageScroll}
          contentContainerStyle={styles.pageScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Mapa del Estado (parte superior, con entorno de valle verde y mini-fotos en pines visitados) */}
          <View style={[styles.mapFrame, { height: mapCardHeight }]}>
            <Svg
              width="100%"
              height="100%"
              viewBox={`${vbMinX} ${vbMinY} ${vbWidth} ${vbHeight}`}
              preserveAspectRatio="xMidYMid meet"
            >
              <Defs>
                <ClipPath id={`state-outer-clip-${state.id}`}>
                  <Path d={state.path} />
                </ClipPath>

                {cities.map((city, idx) => {
                  const zone = zones[idx];
                  if (!zone) return null;
                  return (
                    <ClipPath key={`def-${city.id}`} id={`zone-clip-${city.id}`}>
                      <Path d={zone.path} />
                    </ClipPath>
                  );
                })}

                {cities.map((city, idx) => {
                  const zone = zones[idx];
                  if (!zone || !memories[city.id]?.photoUri) return null;
                  const tx = zone.labelPos.x - thumbW / 2;
                  const ty = zone.labelPos.y - fontSize * 1.4 - thumbH;
                  return (
                    <ClipPath key={`thumb-def-${city.id}`} id={`thumb-clip-${city.id}`}>
                      <Rect x={tx} y={ty} width={thumbW} height={thumbH} rx={thumbR} />
                    </ClipPath>
                  );
                })}
              </Defs>

              {/* Valle verde suave */}
              <Rect
                x={vbMinX - vbWidth * 0.5}
                y={vbMinY - vbHeight * 0.5}
                width={vbWidth * 2}
                height={vbHeight * 2}
                fill="#DCECCF"
              />
              <Ellipse
                cx={vbMinX + vbWidth * 0.15}
                cy={vbMinY + vbHeight * 0.2}
                rx={vbWidth * 0.35}
                ry={vbHeight * 0.24}
                fill="#CCE3BA"
              />
              <Ellipse
                cx={vbMinX + vbWidth * 0.85}
                cy={vbMinY + vbHeight * 0.78}
                rx={vbWidth * 0.38}
                ry={vbHeight * 0.28}
                fill="#C3DCB0"
              />
              <Ellipse
                cx={vbMinX + vbWidth * 0.82}
                cy={vbMinY + vbHeight * 0.16}
                rx={vbWidth * 0.25}
                ry={vbHeight * 0.18}
                fill="#D0E5BF"
              />

              {/* Río y sendero */}
              <Path
                d={`M ${vbMinX - vbWidth * 0.1} ${vbMinY + vbHeight * 0.76} Q ${vbMinX + vbWidth * 0.28} ${vbMinY + vbHeight * 0.58}, ${vbMinX + vbWidth * 0.52} ${vbMinY + vbHeight * 0.82} T ${vbMinX + vbWidth * 1.1} ${vbMinY + vbHeight * 0.68}`}
                fill="none"
                stroke="#B7DDF2"
                strokeWidth={vbWidth * 0.036}
                strokeLinecap="round"
              />
              <Path
                d={`M ${vbMinX - vbWidth * 0.1} ${vbMinY + vbHeight * 0.26} Q ${vbMinX + vbWidth * 0.35} ${vbMinY + vbHeight * 0.12}, ${vbMinX + vbWidth * 0.68} ${vbMinY + vbHeight * 0.32} T ${vbMinX + vbWidth * 1.1} ${vbMinY + vbHeight * 0.22}`}
                fill="none"
                stroke="#F2DFBE"
                strokeWidth={vbWidth * 0.018}
                strokeLinecap="round"
              />

              {/* Árboles */}
              {TREE_SPOTS.map(([rx, ry, sc], idx) => {
                const tx = vbMinX + vbWidth * rx;
                const ty = vbMinY + vbHeight * ry;
                const r = treeScale * sc;
                return (
                  <G key={`tree-${idx}`} opacity={0.88}>
                    <Circle cx={tx} cy={ty} r={r * 0.95} fill="#95BE7E" />
                    <Circle cx={tx - r * 0.35} cy={ty + r * 0.2} r={r * 0.65} fill="#A7CD91" />
                    <Circle cx={tx + r * 0.3} cy={ty - r * 0.15} r={r * 0.55} fill="#84B16C" />
                  </G>
                );
              })}

              {/* Sombra del estado */}
              <Path
                d={state.path}
                transform={`translate(${vbWidth * 0.012}, ${vbHeight * 0.016})`}
                fill="#9CB88A"
                opacity={0.45}
              />

              <Path d={state.path} fill="#FFFFFF" />

              {/* Zonas recortadas al estado */}
              <G clipPath={`url(#state-outer-clip-${state.id})`}>
                {cities.map((city, idx) => {
                  const zone = zones[idx];
                  if (!zone) return null;
                  const memory = memories[city.id];
                  const pastel = PASTEL_ZONE_PALETTE[idx % PASTEL_ZONE_PALETTE.length];

                  return (
                    <G key={city.id} onPress={() => setSelectedCity(city)}>
                      <Path
                        d={zone.path}
                        fill={pastel.fill}
                        stroke="#FFFFFF"
                        strokeWidth={zoneStrokeWidth * 1.4}
                        strokeLinejoin="round"
                      />

                      {memory?.photoUri ? (
                        <SvgImage
                          href={{ uri: memory.photoUri }}
                          x={zone.bbox.minX}
                          y={zone.bbox.minY}
                          width={zone.bbox.width}
                          height={zone.bbox.height}
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={`url(#zone-clip-${city.id})`}
                        />
                      ) : null}

                      <Path
                        d={zone.path}
                        fill="transparent"
                        stroke={memory?.photoUri ? '#FFFFFF' : pastel.stroke}
                        strokeWidth={zoneStrokeWidth}
                        strokeDasharray={
                          memory?.photoUri
                            ? undefined
                            : `${zoneStrokeWidth * 2.5} ${zoneStrokeWidth * 1.5}`
                        }
                      />
                    </G>
                  );
                })}
              </G>

              {/* Borde real del estado */}
              <Path
                d={state.path}
                fill="none"
                stroke="#2D3138"
                strokeWidth={stateStrokeWidth}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* Pines, mini-fotos flotantes (estilo Island Map) y etiquetas */}
              {cities.map((city, idx) => {
                const zone = zones[idx];
                if (!zone) return null;
                const memory = memories[city.id];
                const pastel = PASTEL_ZONE_PALETTE[idx % PASTEL_ZONE_PALETTE.length];
                const labelText = city.isPuebloMagico ? `★ ${city.name}` : city.name;
                const tx = zone.labelPos.x - thumbW / 2;
                const ty = zone.labelPos.y - fontSize * 1.4 - thumbH;

                return (
                  <G key={`label-${city.id}`} onPress={() => setSelectedCity(city)}>
                    {memory?.photoUri ? (
                      <>
                        {/* Mini tarjeta flotante de foto sobre la zona visitada */}
                        <Rect
                          x={tx - zoneStrokeWidth * 0.7}
                          y={ty - zoneStrokeWidth * 0.7}
                          width={thumbW + zoneStrokeWidth * 1.4}
                          height={thumbH + zoneStrokeWidth * 1.4}
                          rx={thumbR}
                          fill="#FFFFFF"
                          stroke="#2D3138"
                          strokeWidth={zoneStrokeWidth * 0.45}
                        />
                        <SvgImage
                          href={{ uri: memory.photoUri }}
                          x={tx}
                          y={ty}
                          width={thumbW}
                          height={thumbH}
                          preserveAspectRatio="xMidYMid slice"
                          clipPath={`url(#thumb-clip-${city.id})`}
                        />
                      </>
                    ) : (
                      <Circle
                        cx={zone.labelPos.x}
                        cy={zone.labelPos.y - fontSize * 0.95}
                        r={dotRadius}
                        fill={pastel.badgeText}
                        stroke="#FFFFFF"
                        strokeWidth={zoneStrokeWidth * 0.8}
                      />
                    )}

                    <SvgText
                      x={zone.labelPos.x}
                      y={zone.labelPos.y + fontSize * 0.45}
                      fontSize={fontSize}
                      fontWeight="800"
                      fill="#FFFFFF"
                      stroke="#FFFFFF"
                      strokeWidth={fontSize * 0.28}
                      strokeLinejoin="round"
                      textAnchor="middle"
                    >
                      {labelText}
                    </SvgText>
                    <SvgText
                      x={zone.labelPos.x}
                      y={zone.labelPos.y + fontSize * 0.45}
                      fontSize={fontSize}
                      fontWeight="800"
                      fill="#22252A"
                      textAnchor="middle"
                    >
                      {labelText}
                    </SvgText>
                  </G>
                );
              })}
            </Svg>
          </View>

          {/* 3 Tarjetas verticales de los lugares más importantes */}
          <View style={styles.collageSection}>
            <View style={styles.collageHeader}>
              <Text style={styles.collageTitle}>Destacados de {state.name}</Text>
              <Text style={styles.collageCount}>
                {visitedCount} {visitedCount === 1 ? 'foto' : 'fotos'}
              </Text>
            </View>

            <View style={styles.threeCardsRow}>
              {topThreePlaces.map((city, idx) => {
                const memory = memories[city.id];
                const pastel = PASTEL_ZONE_PALETTE[idx % PASTEL_ZONE_PALETTE.length];
                const isInspected = inspectedCity?.id === city.id;

                return (
                  <Pressable
                    key={`top3-${city.id}`}
                    style={[
                      styles.verticalCard,
                      isInspected && styles.verticalCardActive,
                      !memory?.photoUri && {
                        backgroundColor: pastel.fill,
                        borderColor: isInspected ? '#2F54B8' : pastel.stroke,
                        borderWidth: isInspected ? 2.2 : 1.5,
                      },
                    ]}
                    onPress={() => {
                      setInspectedCityId((prev) => {
                        const next = prev === city.id ? null : city.id;
                        if (next) {
                          setTimeout(() => {
                            scrollRef.current?.scrollToEnd({ animated: true });
                          }, 80);
                        }
                        return next;
                      });
                    }}
                  >
                    {memory?.photoUri ? (
                      <>
                        <Image
                          source={{ uri: memory.photoUri }}
                          style={styles.collageImage}
                          resizeMode="cover"
                        />
                        <View style={styles.verticalOverlay}>
                          <View
                            style={[
                              styles.verticalTopBadge,
                              memory.isFavorite && styles.verticalTopBadgeStarred,
                            ]}
                          >
                            {memory.isFavorite ? (
                              <AppIcon name="star" size={12} color="#FFFFFF" />
                            ) : city.isPuebloMagico ? (
                              <AppIcon name="star" size={11} color="#FFFFFF" />
                            ) : (
                              <AppIcon name="location" size={11} color="#FFFFFF" />
                            )}
                          </View>
                          <View style={styles.verticalBottom}>
                            <Text style={styles.verticalCityTitle} numberOfLines={2}>
                              {city.name}
                            </Text>
                            <Text style={styles.verticalDateText} numberOfLines={1}>
                              {memory.distanceKm || memory.weatherTemp
                                ? [memory.distanceKm, memory.weatherTemp]
                                    .filter(Boolean)
                                    .join(' · ')
                                : memory.visitedAt}
                            </Text>
                          </View>
                        </View>
                      </>
                    ) : (
                      <View style={styles.verticalEmptyInner}>
                        <View
                          style={[
                            styles.verticalEmptyIcon,
                            { backgroundColor: '#FFFFFF' },
                          ]}
                        >
                          <AppIcon name="camera" size={18} color={pastel.badgeText} />
                        </View>
                        <Text
                          style={[
                            styles.verticalEmptyCity,
                            { color: pastel.badgeText },
                          ]}
                          numberOfLines={2}
                        >
                          {city.isPuebloMagico ? `★ ${city.name}` : city.name}
                        </Text>
                        <Text style={styles.verticalEmptySub}>Subir foto</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* Panel de detalle debajo de las 3 tarjetas */}
            {inspectedCity && (() => {
              const mem = memories[inspectedCity.id];
              return (
                <View style={styles.detailPanel}>
                  <View style={styles.detailHeader}>
                    <View style={styles.detailTitleCol}>
                      <Text style={styles.detailOverline}>
                        {inspectedCity.isPuebloMagico ? '★ PUEBLO MÁGICO' : state.name.toUpperCase()}
                      </Text>
                      <Text style={styles.detailTitle}>{inspectedCity.name}</Text>
                    </View>
                    <Pressable
                      style={styles.detailEditBtn}
                      onPress={() => setSelectedCity(inspectedCity)}
                    >
                      <AppIcon name="camera" size={14} color="#FFFFFF" />
                      <Text style={styles.detailEditText}>
                        {mem?.photoUri ? 'Editar' : 'Subir foto'}
                      </Text>
                    </Pressable>
                  </View>

                  {/* Cuadrícula 2x2 de información del viaje */}
                  <View style={styles.detailGrid}>
                    <View style={styles.detailMetricCard}>
                      <View style={[styles.detailIconCircle, { backgroundColor: '#EDE8FA' }]}>
                        <AppIcon name="navigate" size={15} color="#6E56CF" />
                      </View>
                      <View style={styles.detailMetricBody}>
                        <Text style={styles.detailMetricLabel}>Kilómetros</Text>
                        <Text style={styles.detailMetricValue} numberOfLines={1}>
                          {mem?.distanceKm || 'Sin registrar'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailMetricCard}>
                      <View style={[styles.detailIconCircle, { backgroundColor: '#E1F1FB' }]}>
                        <AppIcon name="time" size={15} color="#2B74B8" />
                      </View>
                      <View style={styles.detailMetricBody}>
                        <Text style={styles.detailMetricLabel}>Duración</Text>
                        <Text style={styles.detailMetricValue} numberOfLines={1}>
                          {mem?.durationText || 'Sin registrar'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailMetricCard}>
                      <View style={[styles.detailIconCircle, { backgroundColor: '#FDECE3' }]}>
                        <AppIcon name="sun" size={15} color="#D96B43" />
                      </View>
                      <View style={styles.detailMetricBody}>
                        <Text style={styles.detailMetricLabel}>Temperatura</Text>
                        <Text style={styles.detailMetricValue} numberOfLines={1}>
                          {mem?.weatherTemp || '--'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailMetricCard}>
                      <View style={[styles.detailIconCircle, { backgroundColor: '#E3F5EC' }]}>
                        <AppIcon name="cloud" size={15} color="#2A6B4B" />
                      </View>
                      <View style={styles.detailMetricBody}>
                        <Text style={styles.detailMetricLabel}>Clima</Text>
                        <Text style={styles.detailMetricValue} numberOfLines={1}>
                          {mem?.weatherCondition || '--'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Fecha y nota */}
                  <View style={styles.detailNoteBox}>
                    <View style={styles.detailDateRow}>
                      <AppIcon name="calendar" size={13} color="#6A7185" />
                      <Text style={styles.detailDateLabel}>
                        {mem?.visitedAt ? `Visita: ${mem.visitedAt}` : 'Aún sin fecha registrada'}
                      </Text>
                    </View>
                    <Text style={styles.detailNoteText}>
                      {mem?.note
                        ? mem.note
                        : 'Toca "Subir foto" o "Editar" para agregar tu recuerdo, distancia, duración y clima de este viaje.'}
                    </Text>
                  </View>
                </View>
              );
            })()}
          </View>
        </ScrollView>

        <CityPhotoModal
          key={`${selectedCity?.id ?? 'none'}-${selectedCity && memories[selectedCity.id] ? 'mem' : 'empty'}`}
          visible={Boolean(selectedCity)}
          city={selectedCity}
          stateName={state.name}
          stateId={state.id}
          zonePolygon={selectedZone?.polygon}
          zoneBbox={selectedZone?.bbox}
          pastelColor={selectedPastel}
          memory={selectedCity ? memories[selectedCity.id] : undefined}
          otherStarredCount={otherStarredCount}
          onClose={() => setSelectedCity(null)}
          onSaveMemory={onSaveMemory}
          onDeleteMemory={onDeleteMemory}
        />
      </SafeAreaView>
    </Modal>
  );
}

const ANDROID_TOP_PAD =
  Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 28) + 8 : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6FA',
    paddingTop: ANDROID_TOP_PAD,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E8F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCircleBtn: {
    backgroundColor: '#E3F5EC',
    borderColor: '#A7D8BF',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  stateTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#191D2B',
    letterSpacing: -0.3,
  },
  stateStats: {
    fontSize: 11.5,
    color: '#6A7185',
    marginTop: 2,
    fontWeight: '600',
  },
  addCityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#EFEAE4',
  },
  addCityInput: {
    flex: 1,
    backgroundColor: '#F4F6FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#191D2B',
    borderWidth: 1,
    borderColor: '#E4E8F2',
  },
  pmToggle: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F4F6FA',
    borderWidth: 1,
    borderColor: '#E4E8F2',
  },
  pmToggleActive: {
    backgroundColor: '#FDF5D9',
    borderColor: '#E0BE5C',
  },
  pmToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C828D',
  },
  pmToggleTextActive: {
    color: '#7D5E0D',
  },
  addCityConfirm: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#2F54B8',
  },
  addCityConfirmText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    paddingBottom: 24,
  },
  mapFrame: {
    marginHorizontal: 14,
    marginTop: 4,
    backgroundColor: '#DCECCF',
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#2D4226',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  collageSection: {
    marginTop: 16,
  },
  collageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  collageTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#191D2B',
  },
  collageCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6A7185',
  },
  threeCardsRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 10,
  },
  verticalCard: {
    flex: 1,
    height: 196,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#E4E8F2',
    position: 'relative',
    shadowColor: '#191D2B',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  verticalCardActive: {
    borderWidth: 2.5,
    borderColor: '#2F54B8',
    transform: [{ translateY: -3 }],
  },
  detailPanel: {
    marginHorizontal: 14,
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E4E8F2',
    padding: 16,
    shadowColor: '#191D2B',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailTitleCol: {
    flex: 1,
    paddingRight: 10,
  },
  detailOverline: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    color: '#D99B26',
  },
  detailTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#191D2B',
    marginTop: 1,
  },
  detailEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#2F54B8',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  detailEditText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  detailMetricCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#F7F8FC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E8ECF6',
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  detailIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailMetricBody: {
    flex: 1,
  },
  detailMetricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#8B92A5',
  },
  detailMetricValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#191D2B',
    marginTop: 1,
  },
  detailNoteBox: {
    backgroundColor: '#F7F8FC',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  detailDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailDateLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6A7185',
  },
  detailNoteText: {
    fontSize: 12.5,
    color: '#343A4A',
    lineHeight: 18,
  },
  collageImage: {
    width: '100%',
    height: '100%',
  },
  verticalOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: 'rgba(18, 22, 34, 0.28)',
  },
  verticalTopBadge: {
    alignSelf: 'flex-end',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalTopBadgeStarred: {
    backgroundColor: '#E0A82E',
  },
  verticalBottom: {
    gap: 2,
  },
  verticalCityTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
    lineHeight: 16,
  },
  verticalDateText: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontSize: 10,
    fontWeight: '700',
  },
  verticalEmptyInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 6,
  },
  verticalEmptyIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalEmptyCity: {
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 16,
  },
  verticalEmptySub: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6A7185',
  },
});
