import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import * as ImageManipulator from 'expo-image-manipulator';
import { db } from './firebase';
import type { CityMemory, CityRegion } from '../types/diary';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado.');
  return db;
}

function generateCode(length = 8): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export type UserGender = 'male' | 'female';

export interface HomeZone {
  cityName: string;
  stateName?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  gender: UserGender;
  diaryId: string | null;
  homeZone: HomeZone | null;
}

/** Lee el perfil guardado en Firestore (users/{uid}). */
export async function getUserProfile(uid: string): Promise<UserProfile> {
  const snap = await getDoc(doc(requireDb(), 'users', uid));
  const data = snap.exists() ? snap.data() : {};
  const rawZone = data.homeZone as HomeZone | undefined;
  return {
    name: (data.name as string) ?? '',
    email: (data.email as string) ?? '',
    gender: data.gender === 'female' ? 'female' : 'male',
    diaryId: (data.diaryId as string) ?? null,
    homeZone: rawZone?.cityName ? rawZone : null,
  };
}

/** Guarda la zona/ciudad anclada del usuario en Firestore (users/{uid}). */
export async function saveUserHomeZone(uid: string, homeZone: HomeZone): Promise<void> {
  await setDoc(
    doc(requireDb(), 'users', uid),
    { homeZone, updatedAt: Date.now() },
    { merge: true }
  );
}

/** Guarda nombre, correo y género del usuario en Firestore al crear la cuenta. */
export async function saveUserProfile(
  uid: string,
  name: string,
  email: string,
  gender: UserGender
): Promise<void> {
  await setDoc(
    doc(requireDb(), 'users', uid),
    { name, email, gender, createdAt: Date.now() },
    { merge: true }
  );
}

/** Crea un diario nuevo; el ID del documento es el código de invitación. */
export async function createDiary(uid: string, name: string): Promise<string> {
  const firestore = requireDb();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCode();
    const ref = doc(firestore, 'diaries', code);
    const exists = (await getDoc(ref)).exists();
    if (exists) continue;
    await setDoc(ref, { name, members: [uid], createdAt: Date.now() });
    await setDoc(doc(firestore, 'users', uid), { diaryId: code }, { merge: true });
    return code;
  }
  throw new Error('No se pudo generar un código. Intenta de nuevo.');
}

/** Se une al diario de la pareja con el código de invitación. */
export async function joinDiary(uid: string, rawCode: string): Promise<string> {
  const firestore = requireDb();
  const code = rawCode.trim().toUpperCase();
  const ref = doc(firestore, 'diaries', code);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Ese código no existe.');
  const members = (snap.data().members as string[]) ?? [];
  if (!members.includes(uid)) {
    if (members.length >= 2) throw new Error('Ese diario ya tiene 2 personas.');
    await updateDoc(ref, { members: arrayUnion(uid) });
  }
  await setDoc(doc(firestore, 'users', uid), { diaryId: code }, { merge: true });
  return code;
}

export function watchMemories(
  diaryId: string,
  onData: (memories: Record<string, CityMemory>) => void
): Unsubscribe {
  return onSnapshot(collection(requireDb(), 'diaries', diaryId, 'memories'), (snap) => {
    const result: Record<string, CityMemory> = {};
    snap.forEach((d) => {
      result[d.id] = d.data() as CityMemory;
    });
    onData(result);
  });
}

export function watchPlaces(
  diaryId: string,
  onData: (places: Record<string, CityRegion[]>) => void
): Unsubscribe {
  return onSnapshot(collection(requireDb(), 'diaries', diaryId, 'places'), (snap) => {
    const result: Record<string, CityRegion[]> = {};
    snap.forEach((d) => {
      const city = d.data() as CityRegion & { stateId: string };
      (result[city.stateId] ??= []).push(city);
    });
    onData(result);
  });
}

export async function saveMemoryRemote(
  diaryId: string,
  uid: string,
  memory: CityMemory
): Promise<void> {
  await setDoc(doc(requireDb(), 'diaries', diaryId, 'memories', memory.cityId), {
    ...memory,
    authorUid: uid,
    updatedAt: Date.now(),
  });
}

export async function deleteMemoryRemote(diaryId: string, cityId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'diaries', diaryId, 'memories', cityId));
}

export async function savePlaceRemote(
  diaryId: string,
  stateId: string,
  city: CityRegion
): Promise<void> {
  await setDoc(doc(requireDb(), 'diaries', diaryId, 'places', city.id), { ...city, stateId });
}

/**
 * Comprime la foto (900px, JPEG) y la devuelve como data URI para guardarla
 * directamente en Firestore (límite 1 MB por documento). Funciona en el plan Spark.
 */
export async function compressPhotoToDataUri(uri: string): Promise<string> {
  const context = ImageManipulator.ImageManipulator.manipulate(uri);
  context.resize({ width: 900 });
  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({
    format: ImageManipulator.SaveFormat.JPEG,
    compress: 0.6,
    base64: true,
  });
  return `data:image/jpeg;base64,${result.base64}`;
}
