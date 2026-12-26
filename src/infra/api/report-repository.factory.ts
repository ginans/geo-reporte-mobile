import { getActiveDataSource } from '../../config/env.config';
import { AuthSession } from '../../core/auth/interfaces/auth-session.interface';
import { IReportRepository } from '../../core/report/interfaces/report-repository.interface';
import { LocalReportAdapter } from './local-report.adapter';
import { SupabaseReportAdapter } from './supabase-report.adapter';

/**
 * Factory que selecciona el adaptador de repositorio según la configuración
 * activa y el tipo de sesión autenticada (Supabase REST o Local AsyncStorage).
 */
export function createReportRepository(session: AuthSession): IReportRepository {
  if (getActiveDataSource() === 'supabase' && session.user.mode === 'supabase') {
    return new SupabaseReportAdapter(session);
  }
  return new LocalReportAdapter(session.user.id);
}
