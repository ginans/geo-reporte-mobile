import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, HelperText, Surface, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_MESSAGES } from '../constants/messages.constants';
import {
  AuthCredentials,
  AuthRegisterInput,
} from '../core/auth/interfaces/auth-session.interface';
import {
  normalizeFullName,
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validateRegisterPassword,
} from '../core/validation/form-validators';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { geoPalette, spacing } from '../theme/app-theme';
import { authScreenStyles as styles } from './styles/auth-screen.styles';

interface AuthScreenProps {
  readonly isSupabaseReady: boolean;
  readonly isSubmitting: boolean;
  readonly authError: string | null;
  readonly onLogin: (credentials: AuthCredentials) => Promise<unknown>;
  readonly onRegister: (input: AuthRegisterInput) => Promise<unknown>;
  readonly onClearError: () => void;
}

const VALIDATION_DEBOUNCE_MS = 600;

export function AuthScreen({
  isSupabaseReady,
  isSubmitting,
  authError,
  onLogin,
  onRegister,
  onClearError,
}: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [dirty, setDirty] = useState({ fullName: false, email: false, password: false });
  const [blurred, setBlurred] = useState({ fullName: false, email: false, password: false });

  const debouncedFullName = useDebouncedValue(fullName, VALIDATION_DEBOUNCE_MS);
  const debouncedEmail = useDebouncedValue(email, VALIDATION_DEBOUNCE_MS);
  const debouncedPassword = useDebouncedValue(password, VALIDATION_DEBOUNCE_MS);

  const isRegister = mode === 'register';

  const currentFullNameError = isRegister ? validateFullName(fullName) : null;
  const currentEmailError = validateEmail(email);
  const currentPasswordError = isRegister
    ? validateRegisterPassword(password)
    : validateLoginPassword(password);

  const isFormValid =
    !currentFullNameError && !currentEmailError && !currentPasswordError;

  const shouldShowFullNameError =
    isRegister &&
    (blurred.fullName || (dirty.fullName && debouncedFullName === fullName));
  const shouldShowEmailError =
    blurred.email || (dirty.email && debouncedEmail === email);
  const shouldShowPasswordError =
    blurred.password || (dirty.password && debouncedPassword === password);

  const visibleFullNameError = shouldShowFullNameError ? currentFullNameError : null;
  const visibleEmailError = shouldShowEmailError ? currentEmailError : null;
  const visiblePasswordError = shouldShowPasswordError ? currentPasswordError : null;

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setDirty({ fullName: false, email: false, password: false });
    setBlurred({ fullName: false, email: false, password: false });
    onClearError();
  };

  const handleSubmit = () => {
    setBlurred({ fullName: true, email: true, password: true });
    onClearError();

    if (!isFormValid || !isSupabaseReady) {
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (isRegister) {
      void onRegister({
        fullName: normalizeFullName(fullName),
        email: cleanEmail,
        password,
      });
      return;
    }
    void onLogin({ email: cleanEmail, password });
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.brandBlock}>
            <View style={styles.logoCircle}>
              <MaterialCommunityIcons name="map-marker-radius" size={38} color="#FFFFFF" />
            </View>
            <Text style={styles.brandTitle}>GeoReporte</Text>
            <Text style={styles.brandSubtitle}>
              Registro y seguimiento de incidencias urbanas en terreno con evidencia fotográfica y GPS.
            </Text>
            <View style={styles.modeBadge}>
              <MaterialCommunityIcons
                name="database-check-outline"
                size={14}
                color={geoPalette.brandPrimary}
              />
              <Text style={styles.modeBadgeText}>Supabase Auth · REST API</Text>
            </View>
          </View>

          <Surface style={styles.card} elevation={2}>
            <View style={styles.modeSwitcher}>
              <Button
                mode={mode === 'login' ? 'contained' : 'text'}
                onPress={() => switchMode('login')}
                contentStyle={styles.switchContent}
                style={styles.switchBtn}
              >
                Iniciar sesión
              </Button>
              <Button
                mode={mode === 'register' ? 'contained' : 'text'}
                onPress={() => switchMode('register')}
                contentStyle={styles.switchContent}
                style={styles.switchBtn}
              >
                Crear cuenta
              </Button>
            </View>

            {!isSupabaseReady ? (
              <View testID="auth-config-warning" style={styles.configWarningBox}>
                <MaterialCommunityIcons
                  name="alert-outline"
                  size={18}
                  color="#9A3412"
                />
                <Text style={styles.configWarningText}>
                  {APP_MESSAGES.config.supabaseMissing}
                </Text>
              </View>
            ) : null}

            {isRegister ? (
              <View>
                <TextInput
                  testID="auth-fullname-input"
                  label="Nombre completo"
                  value={fullName}
                  onChangeText={(value) => {
                    setFullName(value);
                    if (!dirty.fullName) setDirty((prev) => ({ ...prev, fullName: true }));
                  }}
                  onBlur={() => setBlurred((prev) => ({ ...prev, fullName: true }))}
                  mode="outlined"
                  autoCapitalize="words"
                  maxLength={60}
                  left={<TextInput.Icon icon="account-outline" />}
                  error={Boolean(visibleFullNameError)}
                />
                {visibleFullNameError ? (
                  <HelperText type="error" testID="auth-fullname-error">
                    {visibleFullNameError}
                  </HelperText>
                ) : null}
              </View>
            ) : null}

            <View>
              <TextInput
                testID="auth-email-input"
                label="Correo electrónico"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (!dirty.email) setDirty((prev) => ({ ...prev, email: true }));
                }}
                onBlur={() => setBlurred((prev) => ({ ...prev, email: true }))}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                left={<TextInput.Icon icon="email-outline" />}
                error={Boolean(visibleEmailError)}
              />
              {visibleEmailError ? (
                <HelperText type="error" testID="auth-email-error">
                  {visibleEmailError}
                </HelperText>
              ) : null}
            </View>

            <View>
              <TextInput
                testID="auth-password-input"
                label="Contraseña"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (!dirty.password) setDirty((prev) => ({ ...prev, password: true }));
                }}
                onBlur={() => setBlurred((prev) => ({ ...prev, password: true }))}
                mode="outlined"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                left={<TextInput.Icon icon="lock-outline" />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    onPress={() => setShowPassword((prev) => !prev)}
                  />
                }
                error={Boolean(visiblePasswordError)}
              />
              {visiblePasswordError ? (
                <HelperText type="error" testID="auth-password-error">
                  {visiblePasswordError}
                </HelperText>
              ) : isRegister ? (
                <HelperText type="info">
                  Mínimo 8 caracteres, incluyendo mayúscula, minúscula y número.
                </HelperText>
              ) : null}
            </View>

            {authError ? (
              <View testID="auth-error-box" style={styles.errorBox}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={geoPalette.danger}
                />
                <Text style={styles.errorText}>{authError}</Text>
              </View>
            ) : null}

            <Button
              testID="auth-submit-btn"
              mode="contained"
              onPress={handleSubmit}
              loading={isSubmitting}
              disabled={!isFormValid || !isSupabaseReady || isSubmitting}
              contentStyle={styles.primaryBtnContent}
              style={styles.primaryBtn}
            >
              {isRegister ? 'Crear cuenta' : 'Ingresar'}
            </Button>
          </Surface>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
