const FULL_NAME_REGEX =
  /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?:[ '-][A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
const LETTER_REGEX = /[A-Za-zÁÉÍÓÚáéíóúÑñÜü]/g;

export function normalizeFullName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function validateFullName(value: string): string | null {
  const normalized = normalizeFullName(value);
  if (!normalized) {
    return 'Ingresa tu nombre completo.';
  }
  if (normalized.length < 2 || normalized.length > 60) {
    return 'El nombre debe tener entre 2 y 60 caracteres.';
  }
  if (!FULL_NAME_REGEX.test(normalized)) {
    return 'El nombre solo puede contener letras y espacios (sin números ni símbolos).';
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) {
    return 'Ingresa tu correo electrónico.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Ingresa un correo electrónico válido (ej. nombre@correo.cl).';
  }
  return null;
}

export function validateLoginPassword(value: string): string | null {
  if (!value) {
    return 'Ingresa tu contraseña.';
  }
  if (value.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  return null;
}

export function validateRegisterPassword(value: string): string | null {
  if (!value) {
    return 'Crea una contraseña para tu cuenta.';
  }
  if (value.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Debe incluir al menos una letra mayúscula.';
  }
  if (!/[a-z]/.test(value)) {
    return 'Debe incluir al menos una letra minúscula.';
  }
  if (!/[0-9]/.test(value)) {
    return 'Debe incluir al menos un número.';
  }
  return null;
}

export function validateReportTitle(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Ingresa un título breve para identificar la incidencia.';
  }
  if (trimmed.length < 5) {
    return 'El título debe tener al menos 5 caracteres.';
  }
  if (trimmed.length > 100) {
    return 'El título no puede superar los 100 caracteres.';
  }
  const letters = trimmed.match(LETTER_REGEX) ?? [];
  if (letters.length < 3) {
    return 'El título debe describir la incidencia con texto legible.';
  }
  return null;
}

export function validateReportDescription(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Describe lo observado en terreno.';
  }
  if (trimmed.length < 10) {
    return 'La descripción debe tener al menos 10 caracteres.';
  }
  if (trimmed.length > 500) {
    return 'La descripción no puede superar los 500 caracteres.';
  }
  const letters = trimmed.match(LETTER_REGEX) ?? [];
  if (letters.length < 5) {
    return 'La descripción debe incluir detalle legible de lo observado.';
  }
  return null;
}
