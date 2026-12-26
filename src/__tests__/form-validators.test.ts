import {
  normalizeFullName,
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validateRegisterPassword,
  validateReportDescription,
  validateReportTitle,
} from '../core/validation/form-validators';

describe('form-validators', () => {
  describe('validateFullName', () => {
    it('acepta nombres válidos con tildes, ñ, guiones y apóstrofes', () => {
      expect(validateFullName('Camila Rojas Soto')).toBeNull();
      expect(validateFullName("María O'Connor-Pérez")).toBeNull();
      expect(normalizeFullName('  Ana   Bórquez  ')).toBe('Ana Bórquez');
    });

    it('rechaza números, símbolos, vacío o longitud fuera de rango', () => {
      expect(validateFullName('')).toBeTruthy();
      expect(validateFullName('A')).toBeTruthy();
      expect(validateFullName('User123')).toMatch(/solo puede contener letras/i);
      expect(validateFullName('User@!')).toMatch(/solo puede contener letras/i);
      expect(validateFullName('A'.repeat(61))).toBeTruthy();
    });
  });

  describe('validateEmail', () => {
    it('acepta correos válidos y rechaza formatos incompletos', () => {
      expect(validateEmail('usertest@georeporte.dev')).toBeNull();
      expect(validateEmail('')).toBeTruthy();
      expect(validateEmail('usuario@correo')).toBeTruthy();
      expect(validateEmail('sin-arroba.cl')).toBeTruthy();
    });
  });

  describe('passwords', () => {
    it('valida contraseña de login con mínimo 8 caracteres', () => {
      expect(validateLoginPassword('')).toBeTruthy();
      expect(validateLoginPassword('1234567')).toBeTruthy();
      expect(validateLoginPassword('12345678')).toBeNull();
    });

    it('exige 8+ caracteres, mayúscula, minúscula y número al registrarse', () => {
      expect(validateRegisterPassword('')).toBeTruthy();
      expect(validateRegisterPassword('Ab1cd')).toMatch(/8 caracteres/i);
      expect(validateRegisterPassword('abcdefg1')).toMatch(/mayúscula/i);
      expect(validateRegisterPassword('ABCDEFG1')).toMatch(/minúscula/i);
      expect(validateRegisterPassword('Abcdefgh')).toMatch(/número/i);
      expect(validateRegisterPassword('GeoReporte2026')).toBeNull();
    });
  });

  describe('report title and description', () => {
    it('valida título y exige texto legible', () => {
      expect(validateReportTitle('')).toBeTruthy();
      expect(validateReportTitle('abc')).toBeTruthy();
      expect(validateReportTitle('12345')).toMatch(/texto legible/i);
      expect(validateReportTitle('!!!!!')).toMatch(/texto legible/i);
      expect(validateReportTitle('Bache en Av. Providencia')).toBeNull();
    });

    it('valida descripción y exige longitud mínima legible', () => {
      expect(validateReportDescription('')).toBeTruthy();
      expect(validateReportDescription('Corta')).toBeTruthy();
      expect(validateReportDescription('1234567890')).toMatch(/detalle legible/i);
      expect(
        validateReportDescription('Hundimiento profundo frente al paradero en calzada derecha.'),
      ).toBeNull();
    });
  });
});
