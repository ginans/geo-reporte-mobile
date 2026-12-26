import AsyncStorage from '@react-native-async-storage/async-storage';

import { envConfig, getActiveDataSource } from '../../config/env.config';
import { APP_MESSAGES } from '../../constants/messages.constants';
import {
  AuthCredentials,
  AuthRegisterInput,
  AuthSession,
  AuthUser,
} from '../../core/auth/interfaces/auth-session.interface';
import { httpClient, HttpError } from '../http/http-client';
import { sessionStorageService } from '../storage/session-storage.service';

const LOCAL_USERS_KEY = '@georeporte_local_users_v1';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface LocalUserRecord {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly password: string;
  readonly createdAt: string;
}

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

function validateCredentials(credentials: AuthCredentials): void {
  if (!EMAIL_REGEX.test(normalizeEmail(credentials.email))) {
    throw new Error(APP_MESSAGES.validation.emailInvalid);
  }
  if (credentials.password.length < 6) {
    throw new Error(APP_MESSAGES.validation.passwordMinLength);
  }
}

function mapSupabaseSession(payload: SupabaseTokenResponse): AuthSession {
  const user: AuthUser = {
    id: payload.user.id,
    email: payload.user.email ?? '',
    fullName: payload.user.user_metadata?.full_name?.trim() || payload.user.email || 'Usuario',
    mode: 'supabase',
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
 * Servicio de autenticación REST compatible con Supabase Auth y fallback local
 * para desarrollo y evaluación sin backend externo configurado.
 */
export class AuthService {
  async login(credentials: AuthCredentials): Promise<AuthSession> {
    validateCredentials(credentials);
    const email = normalizeEmail(credentials.email);

    if (getActiveDataSource() === 'supabase') {
      const response = await httpClient.post<SupabaseTokenResponse>(
        `${envConfig.supabaseUrl}/auth/v1/token?grant_type=password`,
        { email, password: credentials.password },
        {
          headers: { apikey: envConfig.supabaseAnonKey },
          retries: 1,
        },
      );
      const session = mapSupabaseSession(response.data);
      await sessionStorageService.saveSession(session);
      return session;
    }

    const users = await this.loadLocalUsers();
    const matched = users.find(
      (user) => user.email === email && user.password === credentials.password,
    );
    if (!matched) {
      throw new HttpError({
        status: 401,
        code: 'UNAUTHORIZED',
        userMessage: 'Correo o contraseña incorrectos en modo local.',
      });
    }

    const session = this.buildLocalSession(matched.id, matched.email, matched.fullName);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async register(input: AuthRegisterInput): Promise<AuthSession> {
    validateCredentials(input);
    const fullName = input.fullName.trim();
    if (!fullName) {
      throw new Error(APP_MESSAGES.validation.fullNameRequired);
    }
    const email = normalizeEmail(input.email);

    if (getActiveDataSource() === 'supabase') {
      const response = await httpClient.post<SupabaseSignupResponse>(
        `${envConfig.supabaseUrl}/auth/v1/signup`,
        {
          email,
          password: input.password,
          data: { full_name: fullName },
        },
        {
          headers: { apikey: envConfig.supabaseAnonKey },
          retries: 1,
        },
      );

      if (!response.data.access_token || !response.data.user) {
        throw new Error(
          'Cuenta registrada. Revisa tu correo electrónico para confirmar tu cuenta antes de iniciar sesión.',
        );
      }

      const session = mapSupabaseSession(response.data as SupabaseTokenResponse);
      await sessionStorageService.saveSession(session);
      return session;
    }

    const users = await this.loadLocalUsers();
    if (users.some((user) => user.email === email)) {
      throw new Error('Ya existe una cuenta local registrada con ese correo.');
    }

    const record: LocalUserRecord = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      email,
      fullName,
      password: input.password,
      createdAt: new Date().toISOString(),
    };

    await this.saveLocalUsers([...users, record]);
    const session = this.buildLocalSession(record.id, record.email, record.fullName);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async loginAsDemoInspector(): Promise<AuthSession> {
    const session = this.buildLocalSession(
      'local-demo-inspector',
      'inspector@georeporte.cl',
      'Inspector Municipal',
    );
    await sessionStorageService.saveSession(session);
    return session;
  }

  async refreshSession(refreshToken: string): Promise<AuthSession> {
    const response = await httpClient.post<SupabaseTokenResponse>(
      `${envConfig.supabaseUrl}/auth/v1/token?grant_type=refresh_token`,
      { refresh_token: refreshToken },
      {
        headers: { apikey: envConfig.supabaseAnonKey },
        retries: 1,
      },
    );
    const session = mapSupabaseSession(response.data);
    await sessionStorageService.saveSession(session);
    return session;
  }

  async getCurrentUser(accessToken: string): Promise<AuthUser> {
    const response = await httpClient.get<SupabaseAuthUserPayload>(
      `${envConfig.supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: envConfig.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        retries: 1,
      },
    );
    return {
      id: response.data.id,
      email: response.data.email ?? '',
      fullName: response.data.user_metadata?.full_name?.trim() || response.data.email || 'Usuario',
      mode: 'supabase',
    };
  }

  async logout(session: AuthSession | null): Promise<void> {
    if (session?.user.mode === 'supabase' && getActiveDataSource() === 'supabase') {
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
      stored.user.mode === 'supabase' &&
      getActiveDataSource() === 'supabase' &&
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

  private buildLocalSession(id: string, email: string, fullName: string): AuthSession {
    return {
      accessToken: `local-token-${id}`,
      user: {
        id,
        email,
        fullName,
        mode: 'local',
      },
    };
  }

  private async loadLocalUsers(): Promise<LocalUserRecord[]> {
    const raw = await AsyncStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as LocalUserRecord[]) : [];
    } catch {
      return [];
    }
  }

  private async saveLocalUsers(users: readonly LocalUserRecord[]): Promise<void> {
    await AsyncStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  }
}

export const authService = new AuthService();
