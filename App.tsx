import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Provider as PaperProvider, Surface, Text } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { appTheme, geoPalette, radii, spacing, typography } from './src/theme/app-theme';

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={appTheme}>
        <StatusBar style="dark" />
        <View style={styles.container}>
          <Surface style={styles.card} elevation={1}>
            <Text style={styles.title}>GeoReporte</Text>
            <Text style={styles.subtitle}>
              Incidencias urbanas en terreno — Fase 1 (base del proyecto, dominio y tema UI listos).
            </Text>
          </Surface>
        </View>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: geoPalette.canvas,
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: geoPalette.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: geoPalette.border,
    padding: spacing.xxl,
    gap: spacing.sm,
  },
  title: {
    ...typography.screenTitle,
    color: geoPalette.brandPrimary,
  },
  subtitle: {
    ...typography.body,
    color: geoPalette.inkSecondary,
  },
});
