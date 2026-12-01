"use server";

import type { OrderTotals } from "@/lib/order-totals";
import { z } from "zod";
import { ApiClientError, backendFetch, handleActionError } from "@/lib/api-client";
import { storeProToken } from "@/lib/session";
import type { ProOrderAttachment } from "@/lib/order-attachments";

export type ProMe = {
  user: {
    id: string;
    email: string | null;
    username?: string | null;
    name: string | null;
    role: string;
    isActive: boolean;
    mustChangePassword: boolean;
    emailVerified: string | null;
  };
  customer: {
    id: string;
    companyName: string;
    companyType: string | null;
    siret: string | null;
    vatNumber: string | null;
    contactName: string;
    managerFirstName: string | null;
    managerLastName: string | null;
    email: string | null;
    phone: string;
    mobilePhone: string | null;
    address: string;
    addressLine2: string | null;
    city: string;
    postalCode: string;
    country: string;
    pricingLevel: "C" | "D" | "E" | "F" | null;
    shareCapital: number | null;
    incorporationDate: string | null;
    apeCode: string | null;
    rcsCity: string | null;
    outstandingBalance: number;
  };
};

export type ProOrderSummary = {
  id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  totalAmount: number;
  lockedAt: string | null;
  createdAt: string;
  billingState: "UNINVOICED" | "INVOICED";
  invoiceCount: number;
  _count: { items: number };
  /** HT / VAT / TTC built by Alim Express with each line's VAT rate. Absent on older backends. */
  totals?: OrderTotals;
};

export type ProOrderDetail = ProOrderSummary & {
  updatedAt: string;
  /** The note the client wrote in the cart when ordering. */
  notes?: string | null;
  canEdit?: boolean;
  billing: {
    state: "UNINVOICED" | "INVOICED";
    invoices: ProInvoice[];
  };
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    saleUnit?: "PACK" | "UNIT";
    editablePackSize?: number;
    unitPrice: number;
    discount: number;
    taxRate: number;
    totalPrice: number;
    product: { name: string; sku: string; imageUrl: string | null };
  }>;
  deliveryCity: {
    name: string;
    delivery: { scheduledDate: string; status: string };
  } | null;
  /** Files staff shared with the client. Absent on backends older than this feature. */
  attachments?: ProOrderAttachment[];
};

export type ProInvoice = {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  status: "UNPAID" | "PAID" | "OVERDUE";
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  isSent: boolean;
  orders: Array<{
    id: string;
    orderNumber: string;
    orderDate: string;
    totalAmount: number;
  }>;
};

type Ok<T> = { ok: true } & T;
type Err = { ok: false; error: string; isUnauthorized?: boolean };

async function fail(error: unknown): Promise<Err> {
  return handleActionError(error);
}

export async function getProMe(): Promise<Ok<ProMe> | Err> {
  try {
    const data = await backendFetch<ProMe>("/api/v1/b2b/me", { auth: "required" });
    return { ok: true, ...data };
  } catch (error) {
    return fail(error);
  }
}

const updateProProfileSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(8, "Téléphone trop court.")
    .max(20, "Téléphone trop long (20 caractères maximum).")
    .regex(/^[0-9 +().-]+$/, "Téléphone invalide.")
    .optional(),
  mobilePhone: z
    .string()
    .trim()
    .min(0)
    .optional(),
});

export type UpdateProProfileInput = z.infer<typeof updateProProfileSchema>;
export type UpdateProProfileResult =
  | { ok: true }
  | { ok: false; errors: Record<string, string>; isUnauthorized?: boolean };

export async function updateProProfile(
  input: UpdateProProfileInput,
): Promise<UpdateProProfileResult> {
  const parsed = updateProProfileSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  try {
    await backendFetch("/api/v1/b2b/me", {
      method: "PATCH",
      auth: "required",
      body: parsed.data,
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiClientError) {
      return { ok: false, errors: { form: error.message }, isUnauthorized: error.status === 401 };
    }
    return { ok: false, errors: { form: "Mise à jour impossible pour le moment." } };
  }
}

const changeProPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis."),
    newPassword: z
      .string()
      .min(8, "Mot de passe trop court (8 caractères min).")
      .max(72, "Mot de passe trop long."),
    confirmPassword: z.string().min(1, "Confirmation requise."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export type ChangeProPasswordInput = z.infer<typeof changeProPasswordSchema>;
export type ChangeProPasswordResult =
  | { ok: true }
  | { ok: false; errors: Record<string, string>; isUnauthorized?: boolean };

export async function changeProPassword(
  input: ChangeProPasswordInput,
): Promise<ChangeProPasswordResult> {
  const parsed = changeProPasswordSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  try {
    const result = await backendFetch<{ token?: string }>("/api/v1/b2b/auth/change-password", {
      method: "POST",
      auth: "required",
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      },
    });
    // Changing the password ends every older session, this one included: keep
    // this device signed in with the fresh session the server returns.
    if (result?.token) await storeProToken(result.token);
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiClientError) {
      const errors: Record<string, string> = {};
      if (error.status === 403) errors.currentPassword = error.message;
      else errors.form = error.message;
      return { ok: false, errors, isUnauthorized: error.status === 401 };
    }
    return {
      ok: false,
      errors: { form: "Changement de mot de passe impossible pour le moment." },
    };
  }
}

export async function getProOrders(): Promise<Ok<{ orders: ProOrderSummary[] }> | Err> {
  try {
    const data = await backendFetch<{ orders: ProOrderSummary[] }>(
      "/api/v1/b2b/orders",
      { auth: "required" },
    );
    return { ok: true, orders: data.orders };
  } catch (error) {
    return fail(error);
  }
}

export async function listProInvoices(): Promise<Ok<{ invoices: ProInvoice[] }> | Err> {
  try {
    const data = await backendFetch<{ invoices: ProInvoice[] }>(
      "/api/v1/b2b/invoices",
      { auth: "required" },
    );
    return { ok: true, invoices: data.invoices };
  } catch (error) {
    return fail(error);
  }
}

export async function getProOrderById(
  orderId: string,
): Promise<Ok<{ order: ProOrderDetail }> | Err> {
  try {
    const data = await backendFetch<{ order: ProOrderDetail }>(
      `/api/v1/b2b/orders/${orderId}`,
      { auth: "required" },
    );
    return { ok: true, order: data.order };
  } catch (error) {
    return fail(error);
  }
}

export async function updateProOrder(
  orderId: string,
  updatedAt: string,
  items: { id: string; quantity: number; saleUnit?: "PACK" | "UNIT" }[],
): Promise<Ok<{ updated: true }> | Err> {
  try {
    const result = await backendFetch<{ updated: true }>(
      `/api/v1/b2b/orders/${encodeURIComponent(orderId)}`,
      { method: "POST", auth: "required", body: { updatedAt, items } },
    );
    return { ok: true, updated: result.updated };
  } catch (error) {
    return fail(error);
  }
}
