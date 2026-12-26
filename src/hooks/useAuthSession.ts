import { useCallback, useEffect, useState } from 'react';

import { getActiveDataSource, isSupabaseConfigured } from '../config/env.config';
import {
  AuthCredentials,
  AuthRegisterInput,
  AuthSession,
} from '../core/auth/interfaces/auth-session.interface';
import { authService } from '../infra/api/auth.service';

export interface AuthActionResult {
  readonly ok: boolean;
  readonly session?: AuthSession;
  readonly message?: string;
}

export function useAuthSession() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isRestoring, setIsRestoring] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const dataSourceMode = getActiveDataSource();
  const isSupabaseReady = isSupabaseConfigured();

  useEffect(() => {
    let active = true;
    void authService
      .restoreSession()
      .then((restored) => {
        if (active) setSession(restored);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setIsRestoring(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const login = useCallback(async (credentials: AuthCredentials): Promise<AuthActionResult> => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      const nextSession = await authService.login(credentials);
      setSession(nextSession);
      return { ok: true, session: nextSession };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo iniciar sesión. Intenta nuevamente.';
      setAuthError(message);
      return { ok: false, message };
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const register = useCallback(async (input: AuthRegisterInput): Promise<AuthActionResult> => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      const nextSession = await authService.register(input);
      setSession(nextSession);
      return { ok: true, session: nextSession };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo crear la cuenta. Intenta nuevamente.';
      setAuthError(message);
      return { ok: false, message };
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const loginAsDemoInspector = useCallback(async (): Promise<AuthActionResult> => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      const nextSession = await authService.loginAsDemoInspector();
      setSession(nextSession);
      return { ok: true, session: nextSession };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo abrir la sesión local.';
      setAuthError(message);
      return { ok: false, message };
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsSubmitting(true);
    setAuthError(null);
    try {
      await authService.logout(session);
      setSession(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [session]);

  return {
    session,
    isRestoring,
    isSubmitting,
    authError,
    dataSourceMode,
    isSupabaseReady,
    login,
    register,
    loginAsDemoInspector,
    logout,
    clearAuthError,
  };
}
