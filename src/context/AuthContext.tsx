import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import {
  createDiary,
  getUserProfile,
  joinDiary,
  saveUserHomeZone,
  saveUserProfile,
  type HomeZone,
  type UserGender,
} from '../lib/diaryService';

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  user: User | null;
  diaryId: string | null;
  /** Primer nombre del usuario (sin apellidos) */
  firstName: string;
  gender: UserGender;
  homeZone: HomeZone | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, gender: UserGender) => Promise<void>;
  logOut: () => Promise<void>;
  updateHomeZone: (zone: HomeZone) => Promise<void>;
  createNewDiary: (name: string) => Promise<void>;
  joinWithCode: (code: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [diaryId, setDiaryId] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [gender, setGender] = useState<UserGender>('male');
  const [homeZone, setHomeZone] = useState<HomeZone | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const profile = await getUserProfile(nextUser.uid);
          setDiaryId(profile.diaryId);
          if (profile.name) setProfileName(profile.name);
          setGender(profile.gender);
          setHomeZone(profile.homeZone);
        } catch {
          setDiaryId(null);
        }
      } else {
        setDiaryId(null);
        setProfileName('');
        setGender('male');
        setHomeZone(null);
      }
      setLoading(false);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase no está configurado.');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string, nextGender: UserGender) => {
      if (!auth) throw new Error('Firebase no está configurado.');
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = name.trim();
      if (cleanName) await updateProfile(cred.user, { displayName: cleanName });
      await saveUserProfile(
        cred.user.uid,
        cleanName,
        cred.user.email ?? email.trim(),
        nextGender
      );
      setProfileName(cleanName);
      setGender(nextGender);
    },
    []
  );

  const logOut = useCallback(async () => {
    if (auth) await signOut(auth);
  }, []);

  const createNewDiary = useCallback(
    async (name: string) => {
      if (!user) return;
      setDiaryId(await createDiary(user.uid, name.trim() || 'Nuestro diario'));
    },
    [user]
  );

  const joinWithCode = useCallback(
    async (code: string) => {
      if (!user) return;
      setDiaryId(await joinDiary(user.uid, code));
    },
    [user]
  );

  const updateHomeZone = useCallback(
    async (zone: HomeZone) => {
      setHomeZone(zone);
      if (user) {
        await saveUserHomeZone(user.uid, zone);
      }
    },
    [user]
  );

  const rawName = profileName || user?.displayName || '';
  const firstName = rawName.trim().split(/\s+/)[0] ?? '';

  const value = useMemo(
    () => ({
      configured: isFirebaseConfigured,
      loading,
      user,
      diaryId,
      firstName,
      gender,
      homeZone,
      signIn,
      signUp,
      logOut,
      updateHomeZone,
      createNewDiary,
      joinWithCode,
    }),
    [loading, user, diaryId, firstName, gender, homeZone, signIn, signUp, logOut, updateHomeZone, createNewDiary, joinWithCode]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'El correo no es válido.';
    case 'auth/missing-password':
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/email-already-in-use':
      return 'Ese correo ya tiene una cuenta. Inicia sesión.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera un momento.';
    case 'auth/network-request-failed':
      return 'Sin conexión. Revisa tu internet.';
    default:
      return (error as Error)?.message || 'Ocurrió un error. Intenta de nuevo.';
  }
}
