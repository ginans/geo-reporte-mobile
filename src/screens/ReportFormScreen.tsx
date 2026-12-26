import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import {
  ActivityIndicator,
  Button,
  HelperText,
  Surface,
  Text,
  TextInput,
} from 'react-native-paper';

import { PermissionDialogKind } from '../components/ui/PermissionAlertDialog';
import { PermissionStatus } from '../core/device/enums/permission-status.enum';
import {
  REPORT_CATEGORIES,
  ReportCategory,
} from '../core/report/enums/report-category.enum';
import {
  REPORT_PRIORITIES,
  REPORT_PRIORITY_LABELS,
  ReportPriority,
} from '../core/report/enums/report-priority.enum';
import { ReportLocation } from '../core/report/interfaces/report-location.interface';
import {
  CreateReportInput,
  Report,
  UpdateReportInput,
} from '../core/report/interfaces/report.interface';
import { WeatherSnapshot } from '../core/report/interfaces/weather-snapshot.interface';
import {
  validateReportDescription,
  validateReportTitle,
} from '../core/validation/form-validators';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatCoordinates } from '../infra/device/location.service';
import { peripheralsService } from '../infra/device/peripherals.service';
import { geoPalette, priorityPalette } from '../theme/app-theme';
import { reportFormScreenStyles as styles } from './styles/report-form-screen.styles';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface ReportFormScreenProps {
  readonly editingReport: Report | null;
  readonly isMutating: boolean;
  readonly onSubmitCreate: (input: CreateReportInput) => Promise<boolean>;
  readonly onSubmitUpdate: (id: string, input: UpdateReportInput) => Promise<boolean>;
  readonly onCancelEdit: () => void;
  readonly onPermissionBlocked: (kind: PermissionDialogKind, message: string) => void;
  readonly onToast: (message: string) => void;
}

export function ReportFormScreen({
  editingReport,
  isMutating,
  onSubmitCreate,
  onSubmitUpdate,
  onCancelEdit,
  onPermissionBlocked,
  onToast,
}: ReportFormScreenProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>(ReportCategory.Pothole);
  const [priority, setPriority] = useState<ReportPriority>(ReportPriority.Medium);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoMeta, setPhotoMeta] = useState<string | null>(null);
  const [location, setLocation] = useState<ReportLocation | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);
  const [isCapturingGps, setIsCapturingGps] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dirty, setDirty] = useState({ title: false, description: false });
  const [blurred, setBlurred] = useState({ title: false, description: false });

  const debouncedTitle = useDebouncedValue(title, 600);
  const debouncedDescription = useDebouncedValue(description, 600);

  const gpsAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (editingReport) {
      setTitle(editingReport.title);
      setDescription(editingReport.description);
      setCategory(editingReport.category);
      setPriority(editingReport.priority);
      setPhotoUri(editingReport.photoUri);
      setPhotoDataUrl(editingReport.photoDataUrl);
      setPhotoMeta(editingReport.photoUri || editingReport.photoDataUrl ? 'Evidencia guardada' : null);
      setLocation(editingReport.location);
      setWeather(editingReport.weather);
    } else {
      resetForm();
    }
    setDirty({ title: false, description: false });
    setBlurred({ title: false, description: false });
  }, [editingReport]);

  useEffect(() => {
    return () => {
      gpsAbortRef.current?.abort();
    };
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory(ReportCategory.Pothole);
    setPriority(ReportPriority.Medium);
    setPhotoUri(null);
    setPhotoDataUrl(null);
    setPhotoMeta(null);
    setLocation(null);
    setWeather(null);
    setDirty({ title: false, description: false });
    setBlurred({ title: false, description: false });
  };

  const currentTitleError = validateReportTitle(title);
  const currentDescriptionError = validateReportDescription(description);
  const isFormValid = !currentTitleError && !currentDescriptionError;

  const titleError =
    blurred.title || (dirty.title && debouncedTitle === title) ? currentTitleError : null;
  const descriptionError =
    blurred.description || (dirty.description && debouncedDescription === description)
      ? currentDescriptionError
      : null;

  const handleCapturePhoto = async (source: 'camera' | 'gallery') => {
    setIsCapturingPhoto(true);
    try {
      const result =
        source === 'camera'
          ? await peripheralsService.capturePhoto()
          : await peripheralsService.pickPhoto();

      if (result.ok && result.data) {
        setPhotoUri(result.data.uri);
        setPhotoDataUrl(result.data.dataUrl || null);
        const kb = result.data.sizeBytes ? `${Math.max(1, Math.round(result.data.sizeBytes / 1024))} KB` : '';
        setPhotoMeta(`${result.data.fileName} · ${result.data.width}×${result.data.height}${kb ? ` · ${kb}` : ''}`);
        void peripheralsService.tapFeedback();
        return;
      }

      if (result.status === PermissionStatus.Blocked && result.message) {
        onPermissionBlocked('camera', result.message);
        return;
      }
      if (result.status !== 'cancelled' && result.message) {
        onToast(result.message);
      }
    } finally {
      setIsCapturingPhoto(false);
    }
  };

  const handleCaptureGps = async () => {
    gpsAbortRef.current?.abort();
    const controller = new AbortController();
    gpsAbortRef.current = controller;

    setIsCapturingGps(true);
    try {
      const result = await peripheralsService.captureLocationWithContext(controller.signal);
      if (controller.signal.aborted) return;

      if (result.ok && result.data) {
        setLocation(result.data.location);
        setWeather(result.data.weather);
        void peripheralsService.tapFeedback();
        onToast(
          result.data.location.address
            ? `Ubicación obtenida: ${result.data.location.address}`
            : 'Coordenadas GPS registradas.',
        );
        return;
      }

      if (result.status === PermissionStatus.Blocked && result.message) {
        onPermissionBlocked('location', result.message);
        return;
      }
      if (result.message) {
        onToast(result.message);
      }
    } finally {
      if (gpsAbortRef.current === controller) {
        gpsAbortRef.current = null;
      }
      setIsCapturingGps(false);
    }
  };

  const handleSubmit = async () => {
    setBlurred({ title: true, description: true });
    if (!isFormValid) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingReport) {
        const ok = await onSubmitUpdate(editingReport.id, {
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          photoUri,
          photoDataUrl,
          location,
          weather,
        });
        if (ok) {
          resetForm();
        }
      } else {
        const ok = await onSubmitCreate({
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          photoUri,
          photoDataUrl,
          location,
          weather,
        });
        if (ok) {
          resetForm();
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const busy = isMutating || isSubmitting;
  const previewUri = photoUri || photoDataUrl;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Surface style={styles.sectionCard} elevation={1}>
          <Text style={styles.sectionTitle}>
            {editingReport ? 'Editar incidencia urbana' : 'Detalles de la incidencia'}
          </Text>

          <View>
            <TextInput
              testID="form-title-input"
              label="Título de la incidencia *"
              placeholder="Ej: Bache profundo en pista derecha"
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                if (!dirty.title) setDirty((prev) => ({ ...prev, title: true }));
              }}
              onBlur={() => setBlurred((prev) => ({ ...prev, title: true }))}
              mode="outlined"
              maxLength={100}
              error={Boolean(titleError)}
            />
            {titleError ? <HelperText type="error">{titleError}</HelperText> : null}
          </View>

          <View>
            <TextInput
              testID="form-description-input"
              label="Descripción observada *"
              placeholder="Describe el estado, tamaño o riesgo en la vía pública..."
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                if (!dirty.description) setDirty((prev) => ({ ...prev, description: true }));
              }}
              onBlur={() => setBlurred((prev) => ({ ...prev, description: true }))}
              mode="outlined"
              multiline
              numberOfLines={4}
              maxLength={500}
              style={styles.textarea}
              error={Boolean(descriptionError)}
            />
            {descriptionError ? (
              <HelperText type="error">{descriptionError}</HelperText>
            ) : (
              <HelperText type="info">{description.trim().length}/500 caracteres</HelperText>
            )}
          </View>

          <Text style={styles.fieldLabel}>Categoría</Text>
          <View style={styles.optionGrid}>
            {REPORT_CATEGORIES.map((item) => {
              const selected = category === item.value;
              const color = selected ? '#FFFFFF' : geoPalette.inkSecondary;
              return (
                <Pressable
                  key={item.value}
                  testID={`form-category-${item.value}`}
                  onPress={() => setCategory(item.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.categoryChip,
                    selected && styles.categoryChipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons name={item.icon as IconName} size={16} color={color} />
                  <Text style={[styles.chipText, { color }, selected && styles.chipTextSelected]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Prioridad</Text>
          <View style={styles.priorityRow}>
            {REPORT_PRIORITIES.map((item) => {
              const selected = priority === item;
              const token = priorityPalette[item];
              return (
                <Pressable
                  key={item}
                  testID={`form-priority-${item}`}
                  onPress={() => setPriority(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.priorityBtn,
                    selected && {
                      backgroundColor: token.backgroundColor,
                      borderColor: token.borderColor,
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.priorityText,
                      selected && { color: token.textColor, fontWeight: '700' },
                    ]}
                  >
                    {REPORT_PRIORITY_LABELS[item]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Surface>

        <Surface style={styles.sectionCard} elevation={1}>
          <Text style={styles.sectionTitle}>Evidencia fotográfica</Text>
          <Text style={styles.sectionHint}>
            La imagen se redimensiona y comprime automáticamente para ahorrar memoria y datos móviles.
          </Text>

          <View style={styles.actionRow}>
            <Button
              testID="form-camera-btn"
              mode="contained-tonal"
              icon="camera-outline"
              onPress={() => void handleCapturePhoto('camera')}
              disabled={isCapturingPhoto}
              contentStyle={styles.btnContent}
              style={styles.flexBtn}
            >
              Cámara
            </Button>
            <Button
              testID="form-gallery-btn"
              mode="outlined"
              icon="image-outline"
              onPress={() => void handleCapturePhoto('gallery')}
              disabled={isCapturingPhoto}
              contentStyle={styles.btnContent}
              style={styles.flexBtn}
            >
              Galería
            </Button>
          </View>

          {isCapturingPhoto ? (
            <View style={styles.inlineLoader}>
              <ActivityIndicator size="small" color={geoPalette.brandPrimary} />
              <Text style={styles.sectionHint}>Procesando y optimizando fotografía...</Text>
            </View>
          ) : null}

          {previewUri ? (
            <View style={styles.photoPreviewBox}>
              <Image
                source={{ uri: previewUri }}
                style={styles.photoPreview}
                resizeMode="cover"
              />
              <View style={styles.photoFooter}>
                <Text style={styles.photoMeta} numberOfLines={1}>
                  {photoMeta ?? 'Fotografía adjunta'}
                </Text>
                <Pressable
                  onPress={() => {
                    setPhotoUri(null);
                    setPhotoDataUrl(null);
                    setPhotoMeta(null);
                  }}
                  accessibilityRole="button"
                  style={styles.removeBtn}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={16} color={geoPalette.danger} />
                  <Text style={styles.removeText}>Quitar foto</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </Surface>

        <Surface style={styles.sectionCard} elevation={1}>
          <Text style={styles.sectionTitle}>Ubicación GPS y contexto climático</Text>
          <Text style={styles.sectionHint}>
            Al capturar coordenadas consultamos dirección legible (OpenStreetMap Nominatim) y clima (Open-Meteo).
          </Text>

          <Button
            testID="form-gps-btn"
            mode="contained-tonal"
            icon="crosshairs-gps"
            onPress={() => void handleCaptureGps()}
            loading={isCapturingGps}
            disabled={isCapturingGps}
            contentStyle={styles.btnContent}
            style={styles.fullBtn}
          >
            {location ? 'Actualizar ubicación GPS' : 'Obtener ubicación GPS'}
          </Button>

          {location ? (
            <View testID="form-gps-preview" style={styles.gpsCard}>
              <View style={styles.gpsRow}>
                <MaterialCommunityIcons name="map-marker-check" size={20} color={geoPalette.brandPrimary} />
                <View style={styles.gpsTextBlock}>
                  <Text style={styles.gpsAddress}>
                    {location.address || 'Dirección no resuelta (coordenadas guardadas)'}
                  </Text>
                  <Text style={styles.gpsMeta}>
                    {location.commune ? `${location.commune} · ` : ''}
                    {formatCoordinates(location.latitude, location.longitude)}
                    {location.accuracyMeters !== null ? ` (±${location.accuracyMeters} m)` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setLocation(null);
                    setWeather(null);
                  }}
                  accessibilityRole="button"
                  style={styles.clearIconBtn}
                >
                  <MaterialCommunityIcons name="close" size={18} color={geoPalette.inkMuted} />
                </Pressable>
              </View>

              {weather ? (
                <View style={styles.weatherStrip}>
                  <MaterialCommunityIcons name="weather-partly-cloudy" size={18} color={geoPalette.brandAccent} />
                  <Text style={styles.weatherStripText}>
                    {weather.conditionLabel} · {weather.temperatureC.toFixed(1)}°C · Viento{' '}
                    {weather.windSpeedKmh.toFixed(1)} km/h
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </Surface>

        <View style={styles.submitBlock}>
          <Button
            testID="form-submit-btn"
            mode="contained"
            icon={editingReport ? 'content-save-outline' : 'send-outline'}
            onPress={() => void handleSubmit()}
            loading={busy}
            disabled={!isFormValid || busy}
            contentStyle={styles.submitContent}
            style={styles.fullBtn}
          >
            {editingReport ? 'Guardar cambios' : 'Registrar incidencia'}
          </Button>
          {editingReport ? (
            <Button
              mode="outlined"
              onPress={onCancelEdit}
              disabled={busy}
              contentStyle={styles.btnContent}
              style={styles.fullBtn}
            >
              Cancelar edición
            </Button>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
