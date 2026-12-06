import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { ClipPath, Defs, Image as SvgImage, Path } from 'react-native-svg';
import type { CityMemory, CityRegion } from '../types/diary';
import {
  buildCityShapePath,
  type BBox,
  type PastelZoneColor,
  type Point2D,
} from '../utils/svgBbox';
import { persistPhotoToDiary } from '../utils/storage';
import { AppIcon } from './AppIcon';

interface CityPhotoModalProps {
  visible: boolean;
  city: CityRegion | null;
  stateName: string;
  stateId: string;
  zonePolygon?: Point2D[];
  zoneBbox?: BBox;
  pastelColor: PastelZoneColor;
  memory?: CityMemory;
  /** Cantidad de otros lugares ya marcados con estrella en este estado (máx. 3) */
  otherStarredCount: number;
  onClose: () => void;
  onSaveMemory: (memory: CityMemory) => void;
  onDeleteMemory: (cityId: string) => void;
}

const PREVIEW_SIZE = 220;

export function CityPhotoModal({
  visible,
  city,
  stateName,
  stateId,
  zonePolygon,
  zoneBbox,
  pastelColor,
  memory,
  otherStarredCount,
  onClose,
  onSaveMemory,
  onDeleteMemory,
}: CityPhotoModalProps) {
  const [photoUri, setPhotoUri] = useState<string>(memory?.photoUri ?? '');
  const [note, setNote] = useState<string>(memory?.note ?? '');
  const [visitedAt, setVisitedAt] = useState<string>(
    memory?.visitedAt ?? new Date().toISOString().slice(0, 10)
  );
  const [isFavorite, setIsFavorite] = useState<boolean>(Boolean(memory?.isFavorite));
  const [distanceKm, setDistanceKm] = useState<string>(memory?.distanceKm ?? '');
  const [durationText, setDurationText] = useState<string>(memory?.durationText ?? '');
  const [weatherTemp, setWeatherTemp] = useState<string>(memory?.weatherTemp ?? '');
  const [weatherCondition, setWeatherCondition] = useState<string>(
    memory?.weatherCondition ?? ''
  );

  const shapePath = useMemo(() => {
    if (!city) return '';
    if (zonePolygon && zonePolygon.length >= 3 && zoneBbox) {
      const innerSize = PREVIEW_SIZE * 0.84;
      const scale = Math.min(innerSize / zoneBbox.width, innerSize / zoneBbox.height);
      const offsetX = (PREVIEW_SIZE - zoneBbox.width * scale) / 2;
      const offsetY = (PREVIEW_SIZE - zoneBbox.height * scale) / 2;
      return (
        zonePolygon
          .map((p, idx) => {
            const x = ((p.x - zoneBbox.minX) * scale + offsetX).toFixed(2);
            const y = ((p.y - zoneBbox.minY) * scale + offsetY).toFixed(2);
            return `${idx === 0 ? 'M' : 'L'} ${x},${y}`;
          })
          .join(' ') + ' Z'
      );
    }
    return buildCityShapePath(
      PREVIEW_SIZE / 2,
      PREVIEW_SIZE / 2,
      PREVIEW_SIZE * 0.42,
      city.shapeIndex
    );
  }, [city, zonePolygon, zoneBbox]);

  if (!city) return null;

  const clipId = `hero-clip-${city.id}`;

  const handlePickImage = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            'Permiso necesario',
            'Necesitamos acceso a la cámara para tomar una foto de tu viaje.'
          );
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });
        if (!result.canceled && result.assets[0]?.uri) {
          const savedUri = persistPhotoToDiary(result.assets[0].uri, city.id);
          setPhotoUri(savedUri);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            'Permiso necesario',
            'Necesitamos acceso a tus fotos para elegir un recuerdo de este lugar.'
          );
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });
        if (!result.canceled && result.assets[0]?.uri) {
          const savedUri = persistPhotoToDiary(result.assets[0].uri, city.id);
          setPhotoUri(savedUri);
        }
      }
    } catch {
      Alert.alert('Error', 'No se pudo cargar la imagen. Intenta de nuevo.');
    }
  };

  const handleToggleFavorite = () => {
    if (!isFavorite && otherStarredCount >= 3) {
      Alert.alert(
        'Máximo 3 estrellas',
        `Ya marcaste 3 lugares destacados en ${stateName}. Quita una estrella de otro lugar para elegir este.`
      );
      return;
    }
    setIsFavorite((prev) => !prev);
  };

  const handleSave = () => {
    if (!photoUri) {
      Alert.alert(
        'Sube una foto',
        `Elige o toma una foto para llenar la zona de ${city.name}.`
      );
      return;
    }
    onSaveMemory({
      cityId: city.id,
      stateId,
      photoUri,
      note: note.trim(),
      visitedAt: visitedAt.trim() || new Date().toISOString().slice(0, 10),
      isFavorite,
      distanceKm: distanceKm.trim(),
      durationText: durationText.trim(),
      weatherTemp: weatherTemp.trim(),
      weatherCondition: weatherCondition.trim(),
    });
    onClose();
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`¿Quitar el recuerdo de ${city.name}?`)) {
        onDeleteMemory(city.id);
        onClose();
      }
      return;
    }
    Alert.alert(
      'Eliminar recuerdo',
      `¿Quieres quitar la foto y nota de ${city.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            onDeleteMemory(city.id);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />

          {/* Cabecera */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.stateLabel}>{stateName.toUpperCase()}</Text>
              <View style={styles.titleRow}>
                <Text style={styles.cityTitle}>{city.name}</Text>
                {city.isPuebloMagico && (
                  <View style={styles.pmBadge}>
                    <AppIcon name="star" size={11} color="#7D5E0D" />
                    <Text style={styles.pmBadgeText}>Pueblo Mágico</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleToggleFavorite}
                style={[styles.starBtn, isFavorite && styles.starBtnActive]}
                hitSlop={10}
              >
                <AppIcon
                  name="star"
                  size={17}
                  color={isFavorite ? '#D99B26' : '#9BA0AA'}
                />
              </Pressable>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
                <AppIcon name="close" size={17} color="#191D2B" />
              </Pressable>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Tarjeta editorial con la silueta de la zona */}
            <Pressable
              style={[
                styles.silhouetteCard,
                { backgroundColor: photoUri ? '#F7F8FC' : pastelColor.fill },
              ]}
              onPress={() => handlePickImage(false)}
            >
              <Svg width={PREVIEW_SIZE} height={PREVIEW_SIZE}>
                <Defs>
                  <ClipPath id={clipId}>
                    <Path d={shapePath} />
                  </ClipPath>
                </Defs>

                {photoUri ? (
                  <SvgImage
                    href={{ uri: photoUri }}
                    x={0}
                    y={0}
                    width={PREVIEW_SIZE}
                    height={PREVIEW_SIZE}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#${clipId})`}
                  />
                ) : (
                  <Path
                    d={shapePath}
                    fill="#FFFFFF"
                    stroke={pastelColor.stroke}
                    strokeWidth={2.5}
                    strokeDasharray="7 5"
                  />
                )}

                {photoUri ? (
                  <Path
                    d={shapePath}
                    fill="none"
                    stroke="#191D2B"
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                ) : null}
              </Svg>

              {!photoUri && (
                <View style={styles.emptyPromptOverlay} pointerEvents="none">
                  <View style={styles.emptyIconCircle}>
                    <AppIcon name="camera" size={22} color="#2F54B8" />
                  </View>
                  <Text style={styles.emptyPromptText}>
                    Toca para subir tu foto{'\n'}con la forma de {city.name}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* Botones de foto */}
            <View style={styles.photoActionsRow}>
              <Pressable
                style={styles.actionBtnPrimary}
                onPress={() => handlePickImage(false)}
              >
                <AppIcon name="images" size={16} color="#2F54B8" />
                <Text style={styles.actionBtnPrimaryText}>
                  {photoUri ? 'Cambiar foto' : 'Galería'}
                </Text>
              </Pressable>
              {Platform.OS !== 'web' && (
                <Pressable
                  style={styles.actionBtnSecondary}
                  onPress={() => handlePickImage(true)}
                >
                  <AppIcon name="camera" size={16} color="#2A6B4B" />
                  <Text style={styles.actionBtnSecondaryText}>Cámara</Text>
                </Pressable>
              )}
            </View>

            {/* 2x2 Tarjetas de viaje y clima (estilo observación actual) */}
            <Text style={styles.metricsSectionTitle}>Resumen del viaje</Text>
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <View style={[styles.metricIconCircle, { backgroundColor: '#EDE8FA' }]}>
                  <AppIcon name="navigate" size={16} color="#6E56CF" />
                </View>
                <View style={styles.metricBody}>
                  <Text style={styles.metricLabel}>Kilómetros</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={distanceKm}
                    onChangeText={setDistanceKm}
                    placeholder="240 km"
                    placeholderTextColor="#B2B7C4"
                  />
                </View>
              </View>

              <View style={styles.metricCard}>
                <View style={[styles.metricIconCircle, { backgroundColor: '#E1F1FB' }]}>
                  <AppIcon name="time" size={16} color="#2B74B8" />
                </View>
                <View style={styles.metricBody}>
                  <Text style={styles.metricLabel}>Duración</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={durationText}
                    onChangeText={setDurationText}
                    placeholder="3h 20m"
                    placeholderTextColor="#B2B7C4"
                  />
                </View>
              </View>

              <View style={styles.metricCard}>
                <View style={[styles.metricIconCircle, { backgroundColor: '#FDECE3' }]}>
                  <AppIcon name="sun" size={16} color="#D96B43" />
                </View>
                <View style={styles.metricBody}>
                  <Text style={styles.metricLabel}>Temperatura</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={weatherTemp}
                    onChangeText={setWeatherTemp}
                    placeholder="24°C"
                    placeholderTextColor="#B2B7C4"
                  />
                </View>
              </View>

              <View style={styles.metricCard}>
                <View style={[styles.metricIconCircle, { backgroundColor: '#E3F5EC' }]}>
                  <AppIcon name="cloud" size={16} color="#2A6B4B" />
                </View>
                <View style={styles.metricBody}>
                  <Text style={styles.metricLabel}>Clima</Text>
                  <TextInput
                    style={styles.metricInput}
                    value={weatherCondition}
                    onChangeText={setWeatherCondition}
                    placeholder="Soleado"
                    placeholderTextColor="#B2B7C4"
                  />
                </View>
              </View>
            </View>

            {/* Tarjeta de fecha y nota */}
            <View style={styles.infoCard}>
              <View style={styles.fieldRow}>
                <View style={styles.fieldIconBox}>
                  <AppIcon name="calendar" size={16} color="#6A7185" />
                </View>
                <View style={styles.fieldBody}>
                  <Text style={styles.fieldLabel}>FECHA DE VISITA</Text>
                  <TextInput
                    style={styles.inputInline}
                    value={visitedAt}
                    onChangeText={setVisitedAt}
                    placeholder="AAAA-MM-DD"
                    placeholderTextColor="#9BA0AA"
                  />
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.noteSection}>
                <Text style={styles.fieldLabel}>RECUERDO DEL VIAJE</Text>
                <TextInput
                  style={styles.textArea}
                  value={note}
                  onChangeText={setNote}
                  placeholder={`¿Qué fue lo mejor de visitar ${city.name}?`}
                  placeholderTextColor="#9BA0AA"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            <View style={styles.footerButtons}>
              {memory ? (
                <Pressable style={styles.deleteBtn} onPress={handleDelete}>
                  <AppIcon name="trash" size={17} color="#B5384A" />
                </Pressable>
              ) : null}
              <Pressable style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Guardar recuerdo</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(25, 29, 43, 0.44)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxHeight: '92%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DFE3EE',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  stateLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: '#8B92A5',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  cityTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#191D2B',
  },
  pmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FDF5D9',
    borderColor: '#E0BE5C',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  pmBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7D5E0D',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4F6FA',
    borderWidth: 1,
    borderColor: '#E4E8F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starBtnActive: {
    backgroundColor: '#FDF5D9',
    borderColor: '#E0BE5C',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4F6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 10,
  },
  silhouetteCard: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
    borderRadius: 26,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E8ECF6',
    position: 'relative',
  },
  emptyPromptOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  emptyIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E8EEFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyPromptText: {
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '700',
    color: '#525A6E',
    lineHeight: 18,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 14,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#E8EEFF',
    borderWidth: 1,
    borderColor: '#C5D3FA',
    paddingVertical: 11,
    borderRadius: 14,
  },
  actionBtnPrimaryText: {
    color: '#2F54B8',
    fontWeight: '800',
    fontSize: 13.5,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#E3F5EC',
    borderWidth: 1,
    borderColor: '#A7D8BF',
    paddingVertical: 11,
    borderRadius: 14,
  },
  actionBtnSecondaryText: {
    color: '#2A6B4B',
    fontWeight: '800',
    fontSize: 13.5,
  },
  metricsSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#525A6E',
    marginBottom: 8,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8ECF6',
    paddingHorizontal: 11,
    paddingVertical: 10,
    shadowColor: '#22252A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  metricIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricBody: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#8B92A5',
  },
  metricInput: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#191D2B',
    paddingVertical: 1,
    paddingHorizontal: 0,
  },
  infoCard: {
    backgroundColor: '#F7F8FC',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8ECF6',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E8F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldBody: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: '#8B92A5',
    marginBottom: 2,
  },
  inputInline: {
    fontSize: 14,
    fontWeight: '700',
    color: '#191D2B',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  divider: {
    height: 1,
    backgroundColor: '#E8ECF6',
    marginVertical: 10,
  },
  noteSection: {
    gap: 4,
  },
  textArea: {
    minHeight: 68,
    fontSize: 14,
    color: '#191D2B',
    lineHeight: 20,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  deleteBtn: {
    width: 50,
    borderRadius: 16,
    backgroundColor: '#FDECEF',
    borderWidth: 1,
    borderColor: '#F4BCC6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#2F54B8',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
