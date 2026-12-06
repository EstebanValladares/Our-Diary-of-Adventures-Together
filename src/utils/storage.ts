import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { CityMemory, CityRegion } from '../types/diary';

const MEMORIES_STORAGE_KEY = '@diario_aventuras_mx/memories_v1';
const CUSTOM_CITIES_STORAGE_KEY = '@diario_aventuras_mx/custom_cities_v1';

export async function loadMemories(): Promise<Record<string, CityMemory>> {
  try {
    const raw = await AsyncStorage.getItem(MEMORIES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CityMemory>;
  } catch {
    return {};
  }
}

export async function saveMemories(memories: Record<string, CityMemory>): Promise<void> {
  try {
    await AsyncStorage.setItem(MEMORIES_STORAGE_KEY, JSON.stringify(memories));
  } catch {
    // Ignore storage errors silently in UI flow
  }
}

export async function loadCustomCities(): Promise<Record<string, CityRegion[]>> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOM_CITIES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CityRegion[]>;
  } catch {
    return {};
  }
}

export async function saveCustomCities(customCities: Record<string, CityRegion[]>): Promise<void> {
  try {
    await AsyncStorage.setItem(CUSTOM_CITIES_STORAGE_KEY, JSON.stringify(customCities));
  } catch {
    // Ignore storage errors silently in UI flow
  }
}

/**
 * Copies a picked/captured photo into the app's persistent document directory on iOS/Android
 * so it remains available across app restarts. On web, returns the URI as-is.
 */
export function persistPhotoToDiary(sourceUri: string, cityId: string): string {
  if (Platform.OS === 'web') {
    return sourceUri;
  }
  try {
    const diaryDir = new Directory(Paths.document, 'diary');
    diaryDir.create({ intermediates: true, idempotent: true });

    const extMatch = sourceUri.split('?')[0].match(/\.(jpg|jpeg|png|webp|heic)$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const filename = `${cityId}_${Date.now()}.${ext}`;

    const sourceFile = new File(sourceUri);
    const destFile = new File(diaryDir, filename);
    sourceFile.copy(destFile);
    return destFile.uri;
  } catch {
    return sourceUri;
  }
}
