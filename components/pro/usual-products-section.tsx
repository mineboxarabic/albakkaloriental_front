"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import { useQuickAddIndex } from "@/components/pro/quick-add-context";
import { QuickAddRow } from "@/components/pro/quick-add-row";
import { resolveUsualProducts } from "@/lib/quick-add";
import { COLORS } from "@/lib/ui";

const SHOWN_ON_PHONE = 3;
const SHOWN_ON_WIDE = 4;

/**
 * The few products this client orders most, at the top of the catalogue, with
 * a + on each. Hidden until the client has ordered something.
 */
export function UsualProductsSection() {
  const { t } = useLanguage();
  const state = useQuickAddIndex();

  if (state.status === "error") return null;
  const usual = state.status === "ready" ? resolveUsualProducts(state.index) : [];
  if (state.status === "ready" && usual.length === 0) return null;

  return (
    <section aria-labelledby="usual-products-title" className="mb-6">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="usual-products-title" className="text-[16px] font-bold" style={{ color: COLORS.text }}>
          {t("Mes produits habituels")}
        </h2>
        <Link
          href="/pro/habituels"
          className="py-2 text-[13px] font-semibold hover:underline"
          style={{ color: COLORS.primary }}
        >
          {t("Voir tout")}
        </Link>
      </div>
      <div
        className="grid overflow-hidden rounded-xl border bg-white sm:grid-cols-2"
        style={{ borderColor: COLORS.border, gap: 1, background: COLORS.border }}
      >
        {state.status === "ready"
          ? usual.slice(0, SHOWN_ON_WIDE).map(({ usual: u, product }, i) => (
              <div key={`${product.id}:${u.saleUnit}`} className={i >= SHOWN_ON_PHONE ? "hidden sm:block" : undefined}>
                <QuickAddRow product={product} saleUnit={u.saleUnit} />
              </div>
            ))
          : null}
        {/* Two columns from sm up: an odd last row gets a blank partner cell. */}
        {state.status === "ready" && Math.min(usual.length, SHOWN_ON_WIDE) % 2 === 1 && (
          <div aria-hidden className="hidden bg-white sm:block" />
        )}
        {state.status === "ready"
          ? null
          : Array.from({ length: SHOWN_ON_PHONE }, (_, i) => (
              <div key={i} className="flex items-center gap-3 bg-white px-3 py-2.5" aria-hidden>
                <div className="h-[52px] w-[52px] animate-pulse rounded-md" style={{ background: COLORS.beige }} />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-3/4 animate-pulse rounded" style={{ background: COLORS.beige }} />
                  <div className="h-3 w-1/3 animate-pulse rounded" style={{ background: COLORS.beige }} />
                </div>
              </div>
            ))}
      </div>
    </section>
  );
}
