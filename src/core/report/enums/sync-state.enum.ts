export enum SyncState {
  Synced = 'synced',
  PendingCreate = 'pending_create',
  PendingUpdate = 'pending_update',
  PendingDelete = 'pending_delete',
  Error = 'error',
}

export const SYNC_STATE_LABELS: Record<SyncState, string> = {
  [SyncState.Synced]: 'Sincronizado',
  [SyncState.PendingCreate]: 'Pendiente envío',
  [SyncState.PendingUpdate]: 'Pendiente cambio',
  [SyncState.PendingDelete]: 'Pendiente borrado',
  [SyncState.Error]: 'Error sync',
};
