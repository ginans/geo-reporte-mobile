# GeoReporte — Aplicación Móvil de Incidencias Urbanas en Terreno

Aplicación móvil multiplataforma para el registro, consulta, filtrado y gestión de incidencias urbanas en terreno (baches, luminarias apagadas, microbasurales, señalética dañada y fugas de agua). Construida sobre **React Native, Expo SDK 58, TypeScript y React Native Paper 5**, integrada con **Supabase Auth + PostgREST (PostgreSQL con Row Level Security)**, enriquecimiento automático mediante **OpenStreetMap Nominatim** y **Open-Meteo**, operación **offline-first** con cola outbox FIFO, periféricos nativos del dispositivo y pruebas automatizadas con **Jest** y **Playwright** multi-dispositivo.

Desarrollada para el **Instituto Profesional San Sebastián** como entrega del **Examen Final** de la asignatura **Desarrollo de Aplicaciones Móviles (`IF206IINF` — Sección 51)**.

| | |
| :--- | :--- |
| **Desarrolladora** | Gina Norambuena Sánchez |
| **Docente** | Boris Belmar |
| **Asignatura** | Desarrollo de Aplicaciones Móviles (`IF206IINF` — Sección 51) |
| **Institución** | Instituto Profesional San Sebastián |
| **Evaluación** | Examen Final — Unidad de Cierre |

---

## Tabla de contenidos

- [Características](#características)
- [Tecnologías y Stack](#tecnologías-y-stack)
- [Requisitos](#requisitos)
- [Puesta en marcha](#puesta-en-marcha)
- [Comandos útiles](#comandos-útiles)
- [Variables de entorno](#variables-de-entorno)
- [Arquitectura de la aplicación](#arquitectura-de-la-aplicación)
- [Periféricos del dispositivo y permisos](#periféricos-del-dispositivo-y-permisos)
- [Integración con APIs y optimización de red](#integración-con-apis-y-optimización-de-red)
- [Pruebas automatizadas y calidad](#pruebas-automatizadas-y-calidad)
- [Evidencia visual](#evidencia-visual)

---

## Características

- **Autenticación real con Supabase Auth:** Registro e inicio de sesión con correo y contraseña, validación debounced en tiempo real (`600 ms` + `onBlur`), nombre solo con letras/espacios, contraseña de mínimo **8 caracteres** (mayúscula, minúscula y número en registro), persistencia segura de sesión en `expo-secure-store` (nativo) y renovación automática de token (`refresh_token`).
- **CRUD completo de incidencias urbanas:** Crear, listar, buscar con debounce (`350 ms`), filtrar por estado y categoría, editar, cambiar estado (`Pendiente`, `En revisión`, `Resuelto`) y eliminar con diálogo de confirmación (`ConfirmDialog`).
- **Navegación móvil intuitiva:** Barra de pestañas inferior (`Reportes` con badge de pendientes, `Nuevo`, `Resumen`), encabezado con estado de red en vivo (`Online`/`Offline`), ruta de detalle `/reporte/:id`, menú lateral deslizable (`SideMenuDrawer`) y botón flotante `FAB` accesible con una mano.
- **Periféricos del dispositivo:** Captura fotográfica con cámara o galería (**Android System Photo Picker** con `legacy: false` para selección granular), redimensionamiento y compresión JPEG (`1080px` local + `640px` `dataUrl` para subida), validación de peso máximo (`15 MB`), geolocalización GPS (`Accuracy.High` con *Fresh-Cache-First*, timeout controlado de `8 s` y respaldo nativo `reverseGeocodeAsync`), monitoreo de red (`expo-network`) y retroalimentación háptica (`expo-haptics`).
- **Enriquecimiento automático por GPS:** Consulta en paralelo a **OpenStreetMap Nominatim** (dirección y comuna legible en español) y **Open-Meteo** (temperatura, condición climática WMO y viento) con caché TTL en memoria y degradación controlada.
- **Resiliencia Offline-First y Observabilidad:** Caché inmediata en `AsyncStorage` por usuario, cola **outbox FIFO** con *coalescing* inteligente de mutaciones, resincronización automática al recuperar conectividad y panel en vivo de métricas HTTP (requests, latencia promedio, cache hits, reintentos y solicitudes abortadas).

---

## Tecnologías y Stack

| Dependencia | Versión | Rol / Responsabilidad | Archivo Principal |
| :--- | :---: | :--- | :--- |
| **`expo`** | `~58.0.21` | Runtime nativo, config plugins y CLI multiplataforma. | `app.json` |
| **`react-native`** | `0.88.1` | Renderizado nativo Android/iOS (y web vía `react-native-web`). | `App.tsx` |
| **`react`** | `19.3.0` | Composición declarativa, hooks y memoización (`React.memo`). | `src/screens/` |
| **`typescript`** | `~6.0.3` | Tipado estricto separado entre fuente y pruebas. | `tsconfig.json` |
| **`react-native-paper`** | `^5.15.3` | Componentes Material Design 3 (`Searchbar`, `TextInput`, `FAB`, `Snackbar`). | `src/theme/app-theme.ts` |
| **`expo-image-picker`** | `~58.0.10` | Cámara nativa y Android System Photo Picker (`legacy: false`). | `src/infra/device/camera.service.ts` |
| **`expo-image-manipulator`** | `~58.0.16` | Redimensionado (`1080px`/`640px`) y compresión JPEG. | `src/infra/device/camera.service.ts` |
| **`expo-file-system`** | `~58.0.14` | Persistencia local en `report-photos/` y limpieza automática. | `src/infra/device/camera.service.ts` |
| **`expo-location`** | `~58.0.22` | GPS de alta precisión, timeout y geocodificación inversa de respaldo. | `src/infra/device/location.service.ts` |
| **`expo-network`** | `~58.0.6` | Detección reactiva de conectividad Online/Offline. | `src/infra/device/network.service.ts` |
| **`expo-haptics`** | `~58.0.6` | Retroalimentación táctil en acciones críticas. | `src/infra/device/haptics.service.ts` |
| **`expo-secure-store`** | `~58.0.3` | Almacenamiento seguro de sesión y tokens en Keystore/Keychain. | `src/infra/storage/session-storage.service.ts` |
| **`@react-native-async-storage/async-storage`** | `2.2.0` | Caché local por usuario y cola outbox FIFO. | `src/infra/storage/offline-storage.service.ts` |
| **`jest` + `ts-jest`** | `^30.5.2` | Pruebas unitarias e integración con reporte de cobertura. | `src/__tests__/` |
| **`@playwright/test`** | `^1.65.1` | Pruebas E2E multi-dispositivo y captura automatizada de pantallas. | `e2e/georeporte.spec.ts` |

---

## Requisitos

- **Node.js 22 LTS o superior** (verificado en `v24.22.0`)
- **npm** (`>= 10`)
- **Cuenta gratuita en [Supabase](https://supabase.com)** (PostgreSQL + Auth + PostgREST)
- **Expo Go** en un dispositivo Android/iOS (o Android Studio AVD) para probar periféricos nativos
- **Google Chrome** para ejecutar la suite E2E de Playwright

---

## Puesta en marcha

### 1. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/ginans/geo-reporte-mobile.git
cd geo-reporte-mobile
npm install
```

### 2. Configurar Supabase

1. Crear un proyecto en Supabase con **Enable Data API** y **RLS** habilitados.
2. En **SQL Editor → New query**, ejecutar todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) (crea la tabla `public.reports`, índices, trigger `updated_at` y las 4 políticas RLS por `auth.uid() = user_id`).
3. En **Authentication → Sign In / Providers → Email**, desactivar **Confirm email** si deseas probar el registro inmediato sin verificación por correo.

### 3. Configurar variables de entorno

Copia `.env.example` a `.env` y completa las credenciales públicas de tu proyecto (la **URL base sin `/rest/v1/`** y la **Publishable key** `sb_publishable_...`):

```bash
cp .env.example .env
```

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://TU-PROJECT-REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_TU_CLAVE_AQUI
EXPO_PUBLIC_NOMINATIM_URL=https://nominatim.openstreetmap.org
EXPO_PUBLIC_OPEN_METEO_URL=https://api.open-meteo.com/v1
EXPO_PUBLIC_HTTP_TIMEOUT_MS=10000
```

> **Seguridad:** `.env` está excluido de Git mediante `.gitignore`. Nunca utilices la clave `service_role` / `Secret` en la aplicación móvil.

### 4. Levantar la aplicación

```bash
# Servidor Metro para Expo Go (Android / iOS)
npm start

# Versión web en navegador
npm run web

# Android (emulador o dispositivo conectado)
npm run android
```

---

## Comandos útiles

| Comando | Descripción |
| :--- | :--- |
| `npm run typecheck` | Verifica tipado estricto en código fuente y pruebas (`tsc --noEmit`). |
| `npm test` | Ejecuta las 5 suites unitarias/integración con Jest. |
| `npm run test:coverage` | Ejecuta Jest y genera reporte de cobertura en consola y `coverage/`. |
| `npm run test:e2e` | Ejecuta las 15 pruebas E2E de Playwright en 3 perfiles de dispositivo. |
| `npm run emulator:list` | Lista AVDs Android y dispositivos conectados por ADB. |
| `npm run emulator:start:a16` | Inicia el emulador Android 16 (`Pixel_9_API_36`). |
| `npm run emulator:gps` | Inyecta coordenadas de prueba en el emulador (`-33.4489, -70.6693`). |
| `npm run emulator:offline` / `online` | Simula pérdida y recuperación de conectividad en el emulador. |
| `npm run emulator:logcat` | Muestra logs filtrados de React Native, Expo y errores Android. |

---

## Variables de entorno

| Variable | Obligatoria | Valor por defecto | Descripción |
| :--- | :---: | :--- | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | Sí | — | URL base del proyecto Supabase (sin `/rest/v1/`). |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Sí | — | Clave pública (`sb_publishable_...` / `anon`). |
| `EXPO_PUBLIC_NOMINATIM_URL` | No | `https://nominatim.openstreetmap.org` | Endpoint base de OpenStreetMap Nominatim. |
| `EXPO_PUBLIC_OPEN_METEO_URL` | No | `https://api.open-meteo.com/v1` | Endpoint base de Open-Meteo. |
| `EXPO_PUBLIC_HTTP_TIMEOUT_MS` | No | `10000` | Timeout HTTP global en milisegundos. |

---

## Arquitectura de la aplicación

El proyecto separa estrictamente dominio (`src/core/`), infraestructura (`src/infra/`), estado reactivo/ViewModels (`src/hooks/`), presentación (`src/screens/`, `src/components/`) y estilos externos (`styles/*.styles.ts`). Ningún archivo `.tsx` contiene `StyleSheet.create(...)`.

```text
geo-reporte-mobile/
├── App.tsx                             # Shell raíz, navegación tabs/detalle, drawer y diálogos
├── app.json                            # Configuración Expo, permisos Android/iOS y plugins
├── supabase/schema.sql                 # Tabla public.reports, trigger updated_at y RLS
├── scripts/emulator-tools.sh           # Utilidades ADB/AVD para pruebas en emulador
├── e2e/georeporte.spec.ts              # Suite E2E multi-dispositivo (Playwright)
├── screenshots/                        # Evidencias visuales web/móvil y dispositivo físico
└── src/
    ├── config/env.config.ts            # Lectura y validación de variables de entorno
    ├── constants/messages.constants.ts # Mensajes de UX, errores y permisos en español
    ├── theme/app-theme.ts              # Tokens MD3 y principios de UI
    ├── styles/app.styles.ts            # Estilos del shell principal
    ├── core/                           # Capa de dominio (sin dependencias de UI/Expo)
    │   ├── auth/interfaces/            # AuthUser, AuthSession, AuthCredentials
    │   ├── device/                     # PermissionStatus, PeripheralResult
    │   ├── report/                     # Enums, Report, filtros, paginación e IReportRepository
    │   ├── sync/interfaces/            # OutboxItem, SyncResultSummary
    │   └── validation/form-validators.ts
    ├── hooks/                          # ViewModels / Hooks reactivos
    │   ├── useAuthSession.ts
    │   ├── useDebouncedValue.ts
    │   ├── useNetworkMetrics.ts
    │   ├── useNetworkStatus.ts
    │   └── useReports.ts
    ├── infra/                          # Adaptadores, servicios singleton y periféricos
    │   ├── api/                        # auth.service, supabase-report.adapter, enrichment.service, report.mapper
    │   ├── debug/network-metrics.service.ts
    │   ├── device/                     # camera, location, network, haptics y peripherals.service (Facade)
    │   ├── http/http-client.ts         # Interceptores, timeout, AbortController y retry exponencial
    │   ├── storage/                    # session-storage.service y offline-storage.service
    │   └── sync/report-sync.manager.ts # Orquestador offline-first y cola outbox FIFO
    ├── components/
    │   ├── navigation/                 # AppHeader, BottomTabBar, SideMenuDrawer + styles/
    │   ├── reports/                    # ReportCard, ReportFilterBar + styles/
    │   └── ui/                         # StatusBadge, OfflineBanner, ConfirmDialog, PermissionAlertDialog, EmptyStateView, ReportListSkeleton + styles/
    ├── screens/                        # AuthScreen, ReportsListScreen, ReportFormScreen, ReportDetailScreen, SummaryScreen + styles/
    └── __tests__/                      # 5 suites unitarias e integración (Jest)
```

```mermaid
flowchart TB
  UI["Pantallas y Componentes UI<br/>(src/screens, src/components)"] --> VM["ViewModels / Hooks Reactivos<br/>(useReports, useAuthSession, useNetworkStatus)"]
  VM --> SYNC["ReportSyncManager<br/>(Offline-First + Outbox FIFO)"]
  VM --> FACADE["PeripheralsService<br/>(Facade de periféricos)"]
  SYNC --> CACHE["OfflineStorageService<br/>(AsyncStorage por usuario)"]
  SYNC --> ADAPTER["SupabaseReportAdapter<br/>(IReportRepository)"]
  VM --> AUTH["AuthService<br/>(Supabase Auth)"]
  FACADE --> CAM["CameraService<br/>(image-picker / manipulator / fs)"]
  FACADE --> GPS["LocationService<br/>(expo-location + fallback nativo)"]
  FACADE --> NET["NetworkService / HapticsService"]
  FACADE --> ENR["EnrichmentService<br/>(Caché TTL en memoria)"]
  AUTH --> HTTP["HttpClient<br/>(Interceptores · Timeout · Retry · AbortController)"]
  ADAPTER --> HTTP
  ENR --> HTTP
  HTTP --> MET["NetworkMetricsService<br/>(Observer · Ring buffer 50)"]
  HTTP --> SUPA["Supabase Auth & PostgREST<br/>(PostgreSQL + RLS)"]
  HTTP --> NOM["OpenStreetMap Nominatim"]
  HTTP --> OMET["Open-Meteo API"]
```

---

## Periféricos del dispositivo y permisos

- **Cámara y Galería (`CameraService`):** Flujo `checkPermissions() → requestPermissions()`, redimensionado a `1080px` (local) y `640px` (`dataUrl` JPEG comprimido), límite de `15 MB` y **Android System Photo Picker** (`legacy: false`) para seleccionar fotografías puntuales sin solicitar acceso global a toda la galería.
- **Geolocalización GPS (`LocationService`):** Permisos declarativos `ACCESS_FINE_LOCATION` y `ACCESS_COARSE_LOCATION` en `app.json` (Android 12+ muestra selector *Precisa / Aproximada* en entorno nativo/Expo Go), estrategia *Fresh-Cache-First*, lectura `Accuracy.High` con timeout de `8000 ms` y respaldo nativo `reverseGeocodeAsync`.
- **Conectividad y Haptics (`NetworkService`, `HapticsService`):** Detección reactiva Online/Offline mediante `expo-network` y retroalimentación táctil con degradación silenciosa en web o dispositivos sin motor háptico.
- **Permisos bloqueados:** Diálogo `PermissionAlertDialog` con acceso directo a `Linking.openSettings()`.

---

## Integración con APIs y optimización de red

| Servicio | Endpoints principales | Propósito |
| :--- | :--- | :--- |
| **Supabase Auth** | `POST /auth/v1/signup`, `POST /auth/v1/token`, `GET /auth/v1/user`, `POST /auth/v1/logout` | Registro, inicio de sesión, renovación de token y cierre de sesión. |
| **Supabase PostgREST** | `GET / POST / PATCH / DELETE /rest/v1/reports` | CRUD tipado con RLS por `auth.uid() = user_id`, filtros, búsqueda `ilike` y paginación `Range` + `Content-Range`. |
| **OpenStreetMap Nominatim** | `GET /reverse?format=jsonv2&lat={lat}&lon={lon}&accept-language=es` | Geocodificación inversa para calle y comuna legible (`User-Agent` en nativo, caché TTL 15 min). |
| **Open-Meteo** | `GET /forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code,wind_speed_10m` | Temperatura, condición climática y viento al capturar el reporte (caché TTL 10 min). |

**Optimizaciones implementadas:** caché offline-first + outbox FIFO con *coalescing*, debounce (`350 ms` búsqueda / `600 ms` validación) + cancelación por `AbortController`, timeouts y reintentos con backoff exponencial solo en errores transitorios (`TIMEOUT`, `NETWORK`, `408`, `429`, `5xx`), interceptores HTTP sin cabeceras bloqueadas por CORS, paginación `onEndReached`, compresión JPEG, `React.memo` y `Intl.DateTimeFormat` cacheado.

---

## Pruebas automatizadas y calidad

| Herramienta | Resultado verificado | Alcance |
| :--- | :--- | :--- |
| **`npm run typecheck`** | **0 errores** | Código fuente y suites de prueba bajo TypeScript estricto. |
| **Jest (`npm run test:coverage`)** | **5/5 suites · 26/26 pruebas** (`5.95 s`) | `69.34%` Stmts · `56.82%` Branch · `70.93%` Funcs · `71.55%` Lines (`network-metrics` `100%`, `form-validators` `96.82%`, `enrichment` `89.33%`, `supabase-report.adapter` `88.88%`, `http-client` `86.11%`). |
| **Playwright (`npm run test:e2e`)** | **15/15 pruebas** (`26.6 s`) | 5 escenarios × 3 perfiles (`android-pixel7`, `ios-iphone15`, `tablet-galaxy-tab-s10-fe`): auth debounced 8+ chars, subida de imagen comprimida + GPS/clima + CORS, drawer + detalle `/reporte/:id` + CRUD, modo offline/outbox + métricas HTTP y rechazo `> 15 MB`. |
| **`npm audit --omit=dev`** | **0 altas · 0 críticas** | 3 vulnerabilidades moderadas transitivas en `minimatch` (dentro de `@expo/fingerprint`). |

---

## Evidencia visual

### Pruebas automatizadas (Playwright `android-pixel7`)

| Validación debounced en tiempo real | Lista con miniatura y filtros | Menú lateral (Drawer) | Formulario: foto + GPS + clima |
| :---: | :---: | :---: | :---: |
| ![Auth validación](screenshots/01-auth-validacion.png) | ![Lista de reportes](screenshots/02-lista-reportes.png) | ![Menú lateral](screenshots/03-menu-lateral-drawer.png) | ![Formulario foto GPS y clima](screenshots/04-formulario-gps-clima.png) |

| Detalle `/reporte/:id` | Modo offline y cola outbox | Observabilidad HTTP y permisos | Rechazo imagen > 15 MB |
| :---: | :---: | :---: | :---: |
| ![Detalle de reporte](screenshots/05-detalle-reporte.png) | ![Modo offline](screenshots/06-modo-offline-cola.png) | ![Resumen y observabilidad HTTP](screenshots/07-resumen-observabilidad.png) | ![Límite 15 MB](screenshots/08-imagen-limite-15mb.png) |

### Validación real en dispositivo físico Android (Expo Go + Supabase)

| Permiso JIT nativo de cámara | Permiso granular *Precisa / Aproximada* | Formulario con GPS aproximado (`±2000 m`) + clima | Listado real sincronizado con Supabase |
| :---: | :---: | :---: | :---: |
| ![Permiso de cámara Android](screenshots/11-permiso-camara-android.jpg) | ![Permiso GPS Precisa vs Aproximada](screenshots/12-permiso-gps-precisa-aproximada.jpg) | ![Formulario en dispositivo físico con clima](screenshots/13-dispositivo-fisico-gps-aproximada-clima.jpg) | ![Listado en dispositivo físico sincronizado](screenshots/14-dispositivo-fisico-lista-supabase.jpg) |

| Detalle con foto real sincronizada en Supabase *(dirección difuminada por privacidad)* | GPS preciso (`±13 m`) + dirección + clima Open-Meteo (`12.5°C`) *(ubicación difuminada)* |
| :---: | :---: |
| ![Detalle en dispositivo físico](screenshots/09-dispositivo-fisico-detalle.jpg) | ![GPS y clima en dispositivo físico](screenshots/10-dispositivo-fisico-gps-clima.jpg) |
