"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiClientError, backendFetch } from "@/lib/api-client";
import { clearAllPortalSessions, storeProToken } from "@/lib/session";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifiant requis.').max(254),
  password: z.string().min(1, "Mot de passe requis."),
});

export type ProLoginState =
  | { ok: false; error: string; values?: { email?: string; identifier?: string } }
  | null;

function sanitizeRedirect(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || /[\\\x00-\x20]/.test(raw)) return fallback;
  return raw;
}

export async function loginPro(
  _prev: ProLoginState,
  formData: FormData,
): Promise<ProLoginState> {
  const legacyEmail = !formData.has('identifier') && formData.has('email');
  const raw = {
    identifier: String(formData.get('identifier') ?? formData.get('email') ?? '').toLowerCase().trim(),
    password: String(formData.get("password") ?? ""),
  };
  const redirectTo = sanitizeRedirect(
    formData.get("redirectTo") as string | null,
    "/pro/account",
  );

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success || (legacyEmail && !z.string().email().safeParse(raw.identifier).success)) {
    return {
      ok: false,
      error: !parsed.success ? parsed.error.issues[0]?.message ?? 'Identifiant requis.' : 'Adresse e-mail invalide.',
      values: { email: raw.identifier, identifier: raw.identifier },
    };
  }

  try {
    const result = await backendFetch<{
      token: string;
      user: { id: string; email: string | null; username?: string | null };
    }>("/api/v1/b2b/auth/login", {
      method: "POST",
      auth: "none",
      body: legacyEmail ? { email: parsed.data.identifier, password: parsed.data.password } : parsed.data,
    });

    await storeProToken(result.token);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof ApiClientError && error.status === 401 && !legacyEmail ? 'Identifiant ou mot de passe incorrect.' : mapLoginError(error),
      values: { email: raw.identifier, identifier: raw.identifier },
    };
  }

  redirect(redirectTo);
}

function mapLoginError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 401) return "Adresse e-mail ou mot de passe incorrect.";
    return error.message;
  }
  return "Connexion impossible pour le moment.";
}

export async function logoutPro() {
  await clearAllPortalSessions();
  redirect("/pro/login");
}
