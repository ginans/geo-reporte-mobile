import {
  assertSupabaseConfigured,
  envConfig,
  isSupabaseConfigured,
} from '../../config/env.config';
import {
  AuthCredentials,
  AuthRegisterInput,
  AuthSession,
  AuthUser,
} from '../../core/auth/interfaces/auth-session.interface';
import {
  normalizeFullName,
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validateRegisterPassword,
} from '../../core/validation/form-validators';
import { httpClient } from '../http/http-client';
import { sessionStorageService } from '../storage/session-storage.service';

interface SupabaseAuthUserPayload {
  readonly id: string;
  readonly email?: string;
  readonly user_metadata?: {
    readonly full_name?: string;
  };
}

interface SupabaseTokenResponse {
  readonly access_token: string;
  readonly refresh_token?: string;
  readonly expires_in?: number;
  readonly expires_at?: number;
  readonly user: SupabaseAuthUserPayload;
}

interface SupabaseSignupResponse {
  readonly access_token?: string;
  readonly refresh_token?: string;
  readonly expires_in?: number;
  readonly expires_at?: number;
  readonly user?: SupabaseAuthUserPayload;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function buildSession(payload: SupabaseTokenResponse): AuthSession {
  const user: AuthUser = {
    id: payload.user.id,
    email: payload.user.email ?? '',
    fullName:
      payload.user.user_metadata?.full_name?.trim() ||
      payload.user.email ||
      'Inspector',
  };
  const expiresAt =
    typeof payload.expires_at === 'number'
      ? payload.expires_at * 1000
      : typeof payload.expires_in === 'number'
        ? Date.now() + payload.expires_in * 1000
        : undefined;

  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt,
    user,
  };
}

/**
 * Servicio de autenticación REST contra Supabase Auth.
 */
export class AuthService {
  async login(credentials: AuthCredentials): Promise<AuthSession> {
    assertSupabaseConfigured();

    const emailError = validateEmail(credentials.email);
    if (emailError) throw new Error(emailError);

    const passwordError = validateLoginPassword(credentials.password);
    if (passwordError) throw new Error(passwordError);

    const email = normalizeEmail(credentials.email);
    const response = await httpClient.post<SupabaseTokenResponse>(
      `${envConfig.supabaseUrl}/auth/v1/token?grant_type=password`,
      { email, password: credentials.password },
      {
        headers: {
          apikey: envConfig.supabaseAnonKey,
          'X-Client-Info': 'georeporte-mobile/1.0.0',
        },
        retries: 1,
      },
    );

    const session = buildSession(response.data);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async register(input: AuthRegisterInput): Promise<AuthSession> {
    assertSupabaseConfigured();

    const fullNameError = validateFullName(input.fullName);
    if (fullNameError) throw new Error(fullNameError);

    const emailError = validateEmail(input.email);
    if (emailError) throw new Error(emailError);

    const passwordError = validateRegisterPassword(input.password);
    if (passwordError) throw new Error(passwordError);

    const email = normalizeEmail(input.email);
    const fullName = normalizeFullName(input.fullName);

    const response = await httpClient.post<SupabaseSignupResponse>(
      `${envConfig.supabaseUrl}/auth/v1/signup`,
      {
        email,
        password: input.password,
        data: { full_name: fullName },
      },
      {
        headers: {
          apikey: envConfig.supabaseAnonKey,
          'X-Client-Info': 'georeporte-mobile/1.0.0',
        },
        retries: 1,
      },
    );

    if (!response.data.access_token || !response.data.user) {
      throw new Error(
        'Cuenta registrada. Revisa tu correo electrónico para confirmar tu cuenta antes de iniciar sesión.',
      );
    }

    const session = buildSession(response.data as SupabaseTokenResponse);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async refreshSession(refreshToken: string): Promise<AuthSession> {
    assertSupabaseConfigured();

    const response = await httpClient.post<SupabaseTokenResponse>(
      `${envConfig.supabaseUrl}/auth/v1/token?grant_type=refresh_token`,
      { refresh_token: refreshToken },
      {
        headers: {
          apikey: envConfig.supabaseAnonKey,
          'X-Client-Info': 'georeporte-mobile/1.0.0',
        },
        retries: 1,
      },
    );

    const session = buildSession(response.data);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async getCurrentUser(accessToken: string): Promise<AuthUser> {
    assertSupabaseConfigured();

    const response = await httpClient.get<SupabaseAuthUserPayload>(
      `${envConfig.supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: envConfig.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
          'X-Client-Info': 'georeporte-mobile/1.0.0',
        },
        retries: 1,
      },
    );

    return {
      id: response.data.id,
      email: response.data.email ?? '',
      fullName:
        response.data.user_metadata?.full_name?.trim() ||
        response.data.email ||
        'Inspector',
    };
  }

  async logout(session: AuthSession | null): Promise<void> {
    if (session && isSupabaseConfigured()) {
      try {
        await httpClient.post(
          `${envConfig.supabaseUrl}/auth/v1/logout`,
          undefined,
          {
            headers: {
              apikey: envConfig.supabaseAnonKey,
              Authorization: `Bearer ${session.accessToken}`,
            },
            retries: 0,
            timeoutMs: 5_000,
          },
        );
      } catch {
        // cierre best-effort: siempre limpiar la sesión local
      }
    }
    await sessionStorageService.clearSession();
  }

  async restoreSession(): Promise<AuthSession | null> {
    const stored = await sessionStorageService.loadSession();
    if (!stored) return null;

    if (
      isSupabaseConfigured() &&
      stored.expiresAt &&
      stored.expiresAt <= Date.now() + 60_000 &&
      stored.refreshToken
    ) {
      try {
        return await this.refreshSession(stored.refreshToken);
      } catch {
        await sessionStorageService.clearSession();
        return null;
      }
    }

    return stored;
  }
}

export const authService = new AuthService();
