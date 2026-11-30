'use client';

import { useEffect } from 'react';

interface ProSessionGuardProps { contextId: string; reload?: () => void }
const STORAGE_KEY = 'pro_customer_context';
const reloadPage = () => window.location.reload();

export function ProSessionGuard({ contextId, reload = reloadPage }: ProSessionGuardProps) {
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, contextId); } catch { /* Storage may be disabled. */ }
    const changed = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue !== contextId) reload();
    };
    const visible = () => {
      if (document.visibilityState !== 'visible') return;
      try { if (localStorage.getItem(STORAGE_KEY) !== contextId) reload(); } catch { /* No storage. */ }
    };
    window.addEventListener('storage', changed);
    document.addEventListener('visibilitychange', visible);
    return () => { window.removeEventListener('storage', changed); document.removeEventListener('visibilitychange', visible); };
  }, [contextId, reload]);
  return null;
}
