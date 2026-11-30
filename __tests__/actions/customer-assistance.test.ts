import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetch: vi.fn(), store: vi.fn(), get: vi.fn(), set: vi.fn(), session: vi.fn(), redirect: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: mocks.get, set: mocks.set }) }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/api-client', () => ({ backendFetch: mocks.fetch }));
vi.mock('@/lib/session', () => ({ PRO_COOKIE: 'b2b_session', PRO_ADMIN_COOKIE: 'b2b_admin_session', storeProToken: mocks.store, getProSession: mocks.session }));
import { loadAssistanceCustomers, startAssistance, stopAssistance } from '@/actions/customer-assistance';

describe('customer assistance actions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.get.mockImplementation((name: string) => ({ value: name === 'b2b_admin_session' ? 'original-admin' : 'current-session' }));
    mocks.fetch.mockResolvedValue({ token: 'assisted-token', user: { role: 'ADMIN', isActive: true, emailVerified: '2026-01-01', mustChangePassword: false }, customers: [] });
  });
  it('uses the retained admin session for switching, never the customer session', async () => {
    await loadAssistanceCustomers('Ajeco');
    expect(mocks.fetch).toHaveBeenCalledWith('/api/v1/b2b/assistance?q=Ajeco', { bearer: 'original-admin' });
  });
  it('retains the original admin token across switches and performs a full reload', async () => {
    await startAssistance('customer-a');
    expect(mocks.fetch).toHaveBeenCalledWith('/api/v1/b2b/assistance', { method: 'POST', bearer: 'original-admin', body: { customerId: 'customer-a' } });
    expect(mocks.store).toHaveBeenCalledWith('assisted-token');
    expect(mocks.set).toHaveBeenCalledWith(expect.objectContaining({ name: 'b2b_admin_session', value: 'original-admin', httpOnly: true, sameSite: 'lax' }));
  });
  it('does not write cookies when the backend refuses assistance', async () => {
    mocks.fetch.mockRejectedValue(new Error('Forbidden'));
    expect(await startAssistance('customer-a')).toMatchObject({ ok: false });
    expect(mocks.store).not.toHaveBeenCalled();
    expect(mocks.set).not.toHaveBeenCalled();
  });
  it('restores only a server-validated original admin session', async () => {
    await stopAssistance();
    expect(mocks.fetch).toHaveBeenCalledWith('/api/v1/b2b/me', { bearer: 'original-admin' });
    expect(mocks.store).toHaveBeenCalledWith('original-admin');
    expect(mocks.redirect).toHaveBeenCalledWith('/pro/account');
  });
  it('logs out instead of restoring a demoted admin', async () => {
    mocks.fetch.mockResolvedValue({ user: { role: 'CLIENT' } });
    await stopAssistance();
    expect(mocks.store).not.toHaveBeenCalled();
    expect(mocks.set).toHaveBeenCalledWith(expect.objectContaining({ name: 'b2b_session', maxAge: 0 }));
    expect(mocks.redirect).toHaveBeenCalledWith('/pro/login');
  });
  it.each([
    { isActive: false, emailVerified: '2026-01-01', mustChangePassword: false },
    { isActive: true, emailVerified: null, mustChangePassword: false },
    { isActive: true, emailVerified: '2026-01-01', mustChangePassword: true },
  ])('does not restore an administrator whose account is restricted (%j)', async state => {
    mocks.fetch.mockResolvedValue({ user: { role: 'ADMIN', ...state } });
    await stopAssistance();
    expect(mocks.store).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith('/pro/login');
  });
});
