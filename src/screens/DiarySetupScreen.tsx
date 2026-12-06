import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { authErrorMessage, useAuth } from '../context/AuthContext';

export function DiarySetupScreen() {
  const { firstName, createNewDiary, joinWithCode, logOut } = useAuth();
  const [diaryName, setDiaryName] = useState('Nuestro diario');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.eyebrow}>BIENVENIDO{firstName ? `, ${firstName.toUpperCase()}` : ''}</Text>
      <Text style={styles.title}>Conecten su diario</Text>
      <Text style={styles.subtitle}>
        Una persona crea el diario y comparte el código con la otra.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Crear un diario nuevo</Text>
        <TextInput
          style={styles.input}
          value={diaryName}
          onChangeText={setDiaryName}
          placeholder="Nombre del diario"
          placeholderTextColor="#9BA0AA"
        />
        <Pressable
          style={[styles.btn, { backgroundColor: '#7C69EF' }]}
          disabled={busy}
          onPress={() => run(() => createNewDiary(diaryName))}
        >
          <Text style={styles.btnText}>Crear y obtener código</Text>
        </Pressable>
      </View>

      <Text style={styles.or}>— o —</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Unirme con un código</Text>
        <TextInput
          style={[styles.input, styles.codeInput]}
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          placeholder="CÓDIGO"
          placeholderTextColor="#9BA0AA"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
        />
        <Pressable
          style={[styles.btn, { backgroundColor: '#F28C7D' }]}
          disabled={busy || code.trim().length < 6}
          onPress={() => run(() => joinWithCode(code))}
        >
          <Text style={styles.btnText}>Unirme</Text>
        </Pressable>
      </View>

      {busy && <ActivityIndicator style={{ marginTop: 16 }} color="#7C69EF" />}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable onPress={logOut} hitSlop={8}>
        <Text style={styles.logout}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EEF0FC' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  eyebrow: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#F28C7D',
  },
  title: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '800',
    color: '#191D2B',
    marginTop: 2,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#6A7185',
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 24,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#191D2B' },
  input: {
    backgroundColor: '#F4F5FB',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: '#191D2B',
    borderWidth: 1,
    borderColor: '#E4E7F5',
  },
  codeInput: { textAlign: 'center', letterSpacing: 4, fontWeight: '800', fontSize: 18 },
  btn: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  or: { textAlign: 'center', color: '#9BA0AA', marginVertical: 12, fontWeight: '700' },
  error: { color: '#B5384A', textAlign: 'center', marginTop: 14, fontWeight: '600' },
  logout: { textAlign: 'center', marginTop: 22, color: '#6A7185', fontWeight: '700' },
});
