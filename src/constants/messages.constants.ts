export const APP_MESSAGES = {
  config: {
    supabaseMissing:
      'Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env para conectar con Supabase.',
  },
  validation: {
    titleRequired: 'Ingresa un título breve para identificar la incidencia.',
    titleMinLength: 'El título debe tener al menos 5 caracteres.',
    descriptionRequired: 'Describe lo observado en terreno.',
    descriptionMinLength: 'La descripción debe tener al menos 10 caracteres.',
    categoryRequired: 'Selecciona una categoría para el reporte.',
    emailInvalid: 'Ingresa un correo electrónico válido (ej. nombre@correo.cl).',
    passwordMinLength: 'La contraseña debe tener al menos 6 caracteres.',
    fullNameRequired: 'Ingresa tu nombre completo.',
  },
  permissions: {
    cameraDenied: 'Permiso de cámara denegado. Puedes intentarlo nuevamente o adjuntar una foto desde la galería.',
    cameraBlocked: 'La cámara está bloqueada. Habilita el permiso en Configuración del dispositivo para tomar fotos.',
    galleryDenied: 'Permiso de galería denegado. No se pudo seleccionar la imagen.',
    locationDenied: 'Permiso de ubicación denegado. El reporte se guardará sin coordenadas automáticas.',
    locationBlocked: 'Ubicación bloqueada en el sistema. Actívala en Configuración para obtener coordenadas GPS.',
    locationUnavailable: 'No se pudo obtener la señal GPS. Verifica que la ubicación esté encendida e intenta de nuevo.',
  },
  network: {
    offlineBanner: 'Sin conexión a internet. Los cambios se guardan en caché local y se sincronizarán al reconectar.',
    timeout: 'La solicitud tardó demasiado en responder. Reintenta en unos segundos.',
    unauthorized: 'Tu sesión expiró o las credenciales no son válidas. Inicia sesión nuevamente.',
    forbidden: 'No tienes permisos para realizar esta acción sobre el recurso.',
    notFound: 'El reporte solicitado no existe o fue eliminado.',
    serverError: 'El servicio remoto no está disponible por ahora. Intenta nuevamente más tarde.',
    unknownError: 'Ocurrió un error inesperado al comunicarse con el servicio.',
  },
  sync: {
    queuedOffline: 'Reporte guardado sin conexión. Quedó en cola para sincronizar.',
    syncSuccess: 'Sincronización completada con el servidor.',
    syncPartial: 'Algunos reportes no pudieron sincronizarse. Reintenta cuando tengas mejor señal.',
    alreadyUpToDate: 'Todos los reportes están sincronizados.',
  },
  empty: {
    noReportsTitle: 'Aún no hay incidencias registradas',
    noReportsSubtitle: 'Captura una fotografía y ubicación GPS para crear tu primer reporte urbano.',
    noResultsTitle: 'Sin resultados para tu búsqueda',
    noResultsSubtitle: 'Prueba cambiando el texto de búsqueda o quitando los filtros activos.',
    errorTitle: 'No pudimos cargar los reportes',
    errorSubtitle: 'Revisa tu conexión e inténtalo nuevamente.',
  },
} as const;
