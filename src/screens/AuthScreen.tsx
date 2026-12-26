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
import { geoPalette, spacing } from '../theme/app-theme';
import { authScreenStyles as styles } from './styles/auth-screen.styles';

interface AuthScreenProps {
  readonly dataSourceMode: 'local' | 'supabase';
  readonly isSubmitting: boolean;
  readonly authError: string | null;
  readonly onLogin: (credentials: AuthCredentials) => Promise<unknown>;
  readonly onRegister: (input: AuthRegisterInput) => Promise<unknown>;
  readonly onClearError: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthScreen({
  dataSourceMode,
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
  const [submitted, setSubmitted] = useState(false);

  const isRegister = mode === 'register';
  const emailInvalid = submitted && !EMAIL_REGEX.test(email.trim().toLowerCase());
  const passwordInvalid = submitted && password.length < 6;
  const fullNameInvalid = submitted && isRegister && fullName.trim().length < 2;

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setSubmitted(false);
    onClearError();
  };

  const handleSubmit = () => {
    setSubmitted(true);
    onClearError();

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (!EMAIL_REGEX.test(cleanEmail) || password.length < 6) {
      return;
    }
    if (isRegister) {
      if (cleanName.length < 2) return;
      void onRegister({ fullName: cleanName, email: cleanEmail, password });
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
                name={dataSourceMode === 'supabase' ? 'database-check-outline' : 'harddisk'}
                size={14}
                color={geoPalette.brandPrimary}
              />
              <Text style={styles.modeBadgeText}>
                {dataSourceMode === 'supabase'
                  ? 'Conectado a Supabase REST'
                  : 'Modo Local (offline-first)'}
              </Text>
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

            {isRegister ? (
              <View>
                <TextInput
                  testID="auth-fullname-input"
                  label="Nombre completo"
                  value={fullName}
                  onChangeText={setFullName}
                  mode="outlined"
                  autoCapitalize="words"
                  left={<TextInput.Icon icon="account-outline" />}
                  error={fullNameInvalid}
                />
                {fullNameInvalid ? (
                  <HelperText type="error">{APP_MESSAGES.validation.fullNameRequired}</HelperText>
                ) : null}
              </View>
            ) : null}

            <View>
              <TextInput
                testID="auth-email-input"
                label="Correo electrónico"
                value={email}
                onChangeText={setEmail}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                left={<TextInput.Icon icon="email-outline" />}
                error={emailInvalid}
              />
              {emailInvalid ? (
                <HelperText type="error">{APP_MESSAGES.validation.emailInvalid}</HelperText>
              ) : null}
            </View>

            <View>
              <TextInput
                testID="auth-password-input"
                label="Contraseña"
                value={password}
                onChangeText={setPassword}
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
                error={passwordInvalid}
              />
              {passwordInvalid ? (
                <HelperText type="error">{APP_MESSAGES.validation.passwordMinLength}</HelperText>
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
              disabled={isSubmitting}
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
