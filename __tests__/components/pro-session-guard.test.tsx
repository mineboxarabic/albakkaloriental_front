import { fireEvent, render, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProSessionGuard } from '@/components/pro/pro-session-guard';
afterEach(() => { cleanup(); localStorage.clear(); });
it('refreshes another tab when its displayed customer is no longer the active session', () => {
  const reload = vi.fn();
  render(<ProSessionGuard contextId="admin:ajeco" reload={reload} />);
  fireEvent(window, new StorageEvent('storage', { key: 'pro_customer_context', newValue: 'admin:samara' }));
  expect(reload).toHaveBeenCalledOnce();
});
it('does not refresh the tab for an unchanged customer', () => {
  const reload = vi.fn();
  render(<ProSessionGuard contextId="admin:ajeco" reload={reload} />);
  fireEvent(window, new StorageEvent('storage', { key: 'pro_customer_context', newValue: 'admin:ajeco' }));
  expect(reload).not.toHaveBeenCalled();
});
