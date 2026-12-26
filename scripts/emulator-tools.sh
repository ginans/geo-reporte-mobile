#!/usr/bin/env bash
set -euo pipefail

ANDROID_SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
EMULATOR_BIN="$ANDROID_SDK/emulator/emulator"
ADB_BIN="$ANDROID_SDK/platform-tools/adb"
DEFAULT_PACKAGE="com.ginans.georeportemobile"

if [ ! -x "$EMULATOR_BIN" ] || [ ! -x "$ADB_BIN" ]; then
  echo "Error: No se encontró Android SDK en $ANDROID_SDK (faltan emulator o adb)." >&2
  exit 1
fi

usage() {
  cat <<EOF
Uso: $0 <comando> [argumentos]

Comandos disponibles:
  list                          Lista AVDs configurados y emuladores activos
  start <avd_name>              Inicia el emulador Android con aceleración KVM
  gps [lat] [lng]               Inyecta coordenadas GPS (por defecto Santiago -33.4489 -70.6693)
  offline                       Desactiva Wi-Fi y datos móviles en el emulador activo
  online                        Reactiva Wi-Fi y datos móviles en el emulador activo
  revoke-perms [package]        Revoca permisos de cámara y ubicación para probar diálogos JIT
  grant-perms [package]         Concede permisos de cámara y ubicación
  logcat                        Muestra logs filtrados de React Native, Expo y errores Android
  screenshot [ruta_salida]      Guarda captura PNG del emulador activo
EOF
}

cmd="${1:-help}"
shift || true

case "$cmd" in
  list)
    echo "=== Dispositivos virtuales (AVD) ==="
    "$EMULATOR_BIN" -list-avds
    echo ""
    echo "=== Dispositivos conectados (ADB) ==="
    "$ADB_BIN" devices -l
    ;;
  start)
    avd_name="${1:-Pixel_9_API_36}"
    log_file="/tmp/emulator-${avd_name}.log"
    nohup "$EMULATOR_BIN" -avd "$avd_name" -gpu auto -no-snapshot-load >"$log_file" 2>&1 &
    echo "Emulador $avd_name iniciado en segundo plano (log: $log_file)."
    ;;
  gps)
    lat="${1:--33.4489}"
    lng="${2:--70.6693}"
    "$ADB_BIN" emu geo fix "$lng" "$lat"
    echo "Coordenadas GPS inyectadas en emulador: lat=$lat, lng=$lng"
    ;;
  offline)
    "$ADB_BIN" shell svc wifi disable
    "$ADB_BIN" shell svc data disable
    echo "Red desactivada en el emulador (modo offline)."
    ;;
  online)
    "$ADB_BIN" shell svc wifi enable
    "$ADB_BIN" shell svc data enable
    echo "Red reactivada en el emulador (modo online)."
    ;;
  revoke-perms)
    pkg="${1:-$DEFAULT_PACKAGE}"
    "$ADB_BIN" shell pm revoke "$pkg" android.permission.CAMERA || true
    "$ADB_BIN" shell pm revoke "$pkg" android.permission.ACCESS_FINE_LOCATION || true
    "$ADB_BIN" shell pm revoke "$pkg" android.permission.ACCESS_COARSE_LOCATION || true
    echo "Permisos revocados para $pkg."
    ;;
  grant-perms)
    pkg="${1:-$DEFAULT_PACKAGE}"
    "$ADB_BIN" shell pm grant "$pkg" android.permission.CAMERA || true
    "$ADB_BIN" shell pm grant "$pkg" android.permission.ACCESS_FINE_LOCATION || true
    "$ADB_BIN" shell pm grant "$pkg" android.permission.ACCESS_COARSE_LOCATION || true
    echo "Permisos concedidos para $pkg."
    ;;
  logcat)
    "$ADB_BIN" logcat -v time ReactNativeJS:V ExpoModulesCore:V AndroidRuntime:E '*:S'
    ;;
  screenshot)
    out="${1:-screenshots/emulator-capture.png}"
    mkdir -p "$(dirname "$out")"
    "$ADB_BIN" exec-out screencap -p >"$out"
    echo "Captura guardada en $out"
    ;;
  *)
    usage
    exit 1
    ;;
esac
