'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { backendFetch } from '@/lib/api-client';
import { PRO_COOKIE, PRO_ADMIN_COOKIE, storeProToken } from '@/lib/session';

const ADMIN_COOKIE = PRO_ADMIN_COOKIE;
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/' };

export interface AssistanceCustomer {
  id: string;
  companyName: string;
  contactName: string;
  email: string | null;
  username?: string;
}

async function adminToken() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value || jar.get(PRO_COOKIE)?.value;
  if (!token) throw new Error('Authentication required');
  return token;
}

export async function loadAssistanceCustomers(search: string) {
  const token = await adminToken();
  const q = z.string().max(100).parse(search);
  return backendFetch<{ customers: AssistanceCustomer[] }>(`/api/v1/b2b/assistance?q=${encodeURIComponent(q)}`, { bearer: token });
}

export async function startAssistance(customerId: string): Promise<{ ok: true } | { ok: false }> {
  try {
    const token = await adminToken();
    const id = z.string().min(1).max(100).parse(customerId);
    const result = await backendFetch<{ token: string }>('/api/v1/b2b/assistance', {
      method: 'POST', bearer: token, body: { customerId: id },
    });
    await storeProToken(result.token);
    (await cookies()).set({ ...cookieOptions, name: ADMIN_COOKIE, value: token, maxAge: 3600 });
    return { ok: true };
  } catch { return { ok: false }; }
}

export async function stopAssistance() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  let restored = false;
  if (token) {
    try {
      const me = await backendFetch<{ user: { role: string; isActive: boolean; emailVerified: string | null; mustChangePassword: boolean } }>('/api/v1/b2b/me', { bearer: token });
      if (me.user.role === 'ADMIN' && me.user.isActive && me.user.emailVerified && !me.user.mustChangePassword) {
        await storeProToken(token);
        restored = true;
      }
    } catch { /* An expired or demoted admin must sign in again. */ }
  }
  jar.set({ ...cookieOptions, name: ADMIN_COOKIE, value: '', maxAge: 0 });
  if (!restored) jar.set({ ...cookieOptions, name: PRO_COOKIE, value: '', maxAge: 0 });
  redirect(restored ? '/pro/account' : '/pro/login');
}

