import { AppIcon, type AppIconName } from '../components/AppIcon';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type KeyboardTypeOptions,
} from 'react-native';
import { AuthIllustration } from '../components/AuthIllustration';
import { authErrorMessage, useAuth } from '../context/AuthContext';
import type { UserGender } from '../lib/diaryService';

const PRIMARY = '#2F54B8';

interface FieldProps {
  label: string;
  icon: AppIconName;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'words';
  onSubmit?: () => void;
}

function Field({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  secure,
  keyboardType,
  autoCapitalize = 'none',
  onSubmit,
}: FieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secure));

  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <AppIcon name={icon} size={18} color={focused ? PRIMARY : '#9AA3BC'} />
      <View style={styles.fieldBody}>
        <Text style={[styles.fieldLabel, focused && { color: PRIMARY }]}>{label}</Text>
        <TextInput
          style={styles.fieldInput}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#B7BDD0"
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmit}
        />
      </View>
      {secure && (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
          <AppIcon name={hidden ? 'eye' : 'eye-off'} size={20} color="#9AA3BC" />
        </Pressable>
      )}
    </View>
  );
}

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const { height } = useWindowDimensions();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<UserGender>('male');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isLogin = mode === 'login';
  const heroHeight = Math.max(210, height * 0.38);

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      if (isLogin) await signIn(email, password);
      else await signUp(name, email, password, gender);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Ilustración */}
        <View style={{ height: heroHeight }}>
          <AuthIllustration />
          <View style={styles.dots}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
          <View style={styles.badge}>
            <AppIcon name="location" size={18} color={PRIMARY} />
          </View>
        </View>

        {/* Tarjeta */}
        <View style={styles.card}>
          <Text style={styles.title}>{isLogin ? 'Iniciar sesión' : 'Crear cuenta'}</Text>
          <Text style={styles.subtitle}>
            {isLogin
              ? 'Ingresa tus datos para abrir\nnuestro diario de aventuras.'
              : 'Completa tus datos para comenzar\nnuestro diario de aventuras.'}
          </Text>

          <View style={styles.fields}>
            {!isLogin && (
              <>
                <Field
                  label="Nombre"
                  icon="person"
                  value={name}
                  onChangeText={setName}
                  placeholder="¿Cómo te llamas?"
                  autoCapitalize="words"
                />
                <View style={styles.genderRow}>
                  <Pressable
                    style={[
                      styles.genderBtn,
                      gender === 'male' && styles.genderBtnMaleActive,
                    ]}
                    onPress={() => setGender('male')}
                  >
                    <AppIcon
                      name="man"
                      size={18}
                      color={gender === 'male' ? '#2F54B8' : '#7C828D'}
                    />
                    <Text
                      style={[
                        styles.genderText,
                        gender === 'male' && styles.genderTextMaleActive,
                      ]}
                    >
                      Hombre
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.genderBtn,
                      gender === 'female' && styles.genderBtnFemaleActive,
                    ]}
                    onPress={() => setGender('female')}
                  >
                    <AppIcon
                      name="woman"
                      size={18}
                      color={gender === 'female' ? '#B84A7C' : '#7C828D'}
                    />
                    <Text
                      style={[
                        styles.genderText,
                        gender === 'female' && styles.genderTextFemaleActive,
                      ]}
                    >
                      Mujer
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
            <Field
              label="Correo electrónico"
              icon="mail"
              value={email}
              onChangeText={setEmail}
              placeholder="tucorreo@ejemplo.com"
              keyboardType="email-address"
            />
            <Field
              label="Contraseña"
              icon="lock"
              value={password}
              onChangeText={setPassword}
              placeholder="Mínimo 6 caracteres"
              secure
              onSubmit={submit}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <AppIcon name="alert-circle" size={16} color="#B5384A" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.88 }]}
            onPress={submit}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.buttonText}>{isLogin ? 'Entrar' : 'Continuar'}</Text>
                <AppIcon name="arrow-forward" size={18} color="#FFFFFF" />
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              setError('');
              setMode(isLogin ? 'register' : 'login');
            }}
            hitSlop={8}
          >
            <Text style={styles.switchText}>
              {isLogin ? '¿Aún no tienes cuenta? ' : '¿Ya tienes cuenta? '}
              <Text style={styles.switchLink}>{isLogin ? 'Regístrate' : 'Inicia sesión'}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#C9D8FA' },
  scroll: { flexGrow: 1 },
  dots: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 38 : 22,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotActive: { backgroundColor: '#FFFFFF' },
  badge: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 30 : 14,
    right: 18,
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flexGrow: 1,
    marginTop: -30,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 30,
  },
  title: {
    textAlign: 'center',
    fontSize: 30,
    fontWeight: '800',
    color: PRIMARY,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6B7390',
    marginTop: 6,
    marginBottom: 22,
  },
  fields: { gap: 12 },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F4F5FB',
    borderWidth: 1.5,
    borderColor: '#E6EAF5',
  },
  genderBtnMaleActive: {
    backgroundColor: '#E8EEFF',
    borderColor: '#2F54B8',
  },
  genderBtnFemaleActive: {
    backgroundColor: '#FCEBF3',
    borderColor: '#B84A7C',
  },
  genderText: { fontSize: 14, fontWeight: '700', color: '#7C828D' },
  genderTextMaleActive: { color: '#2F54B8' },
  genderTextFemaleActive: { color: '#B84A7C' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderWidth: 1.5,
    borderColor: '#E6EAF5',
    shadowColor: '#2F54B8',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  fieldFocused: { borderColor: PRIMARY },
  fieldBody: { flex: 1 },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#9AA3BC' },
  fieldInput: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1B2340',
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FDECEF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 14,
  },
  errorText: { flex: 1, color: '#B5384A', fontSize: 13, fontWeight: '600' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PRIMARY,
    borderRadius: 18,
    paddingVertical: 16,
    marginTop: 22,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchText: { textAlign: 'center', marginTop: 20, fontSize: 14, color: '#6B7390' },
  switchLink: { color: PRIMARY, fontWeight: '800' },
});
