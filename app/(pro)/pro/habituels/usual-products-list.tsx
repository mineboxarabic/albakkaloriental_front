"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, RotateCw } from "lucide-react";
import { useCart, type CartSaleUnit } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { useQuickAdd, useQuickAddIndex } from "@/components/pro/quick-add-context";
import { QuickAddRow } from "@/components/pro/quick-add-row";
import { maxQuantityFor } from "@/components/pro/use-sale-unit-line";
import { resolveProPrice, supportsUnitSale } from "@/lib/catalog-pricing";
import { resolveUsualProducts, type QuickAddProduct } from "@/lib/quick-add";
import type { UsualProduct } from "@/lib/usual-products";
import { COLORS } from "@/lib/ui";

type UsualRow = { usual: UsualProduct; product: QuickAddProduct };

function rowSaleUnit({ usual, product }: UsualRow): CartSaleUnit {
  return usual.saleUnit === "UNIT" &&
    supportsUnitSale({ unitsPerPack: product.unitsPerPack, unitSellingPrice: null })
    ? "UNIT"
    : "PACK";
}

/** Everything the client usually orders, filterable by section, refillable in one tap. */
export function UsualProductsList() {
  const { t } = useLanguage();
  const state = useQuickAddIndex();
  const quickAdd = useQuickAdd();
  const { items, addItem, updateQty } = useCart();
  const [section, setSection] = useState<string | null>(null);

  const rows = useMemo(
    () => (state.status === "ready" ? resolveUsualProducts(state.index) : []),
    [state],
  );
  const sections = useMemo(
    () => [...new Set(rows.map(({ product }) => product.categoryLabel).filter(Boolean))],
    [rows],
  );
  const visible = section ? rows.filter(({ product }) => product.categoryLabel === section) : rows;

  // What "add like last time" would still change for each visible row.
  const refills = visible.flatMap((row) => {
    const saleUnit = rowSaleUnit(row);
    const { product, usual } = row;
    const price = resolveProPrice(product, saleUnit);
    if (product.isOutOfStock || price <= 0) return [];
    const target = Math.min(
      maxQuantityFor(saleUnit, product.unitsPerPack, product.availableStock),
      usual.lastQuantity,
    );
    const line = items.find((i) => i.productId === product.id && i.saleUnit === saleUnit);
    if (target <= (line?.quantity ?? 0)) return [];
    return [{ product, saleUnit, price, target, line }];
  });

  const refill = () => {
    for (const { product, saleUnit, price, target, line } of refills) {
      if (line) {
        void updateQty(line.lineId, target);
      } else {
        void addItem(
          {
            productId: product.id,
            name: product.name,
            imageUrl: product.imageUrl,
            unitPrice: price,
            saleUnit,
            unitsPerPack: product.unitsPerPack,
          },
          target,
        );
      }
    }
  };

  if (state.status === "error") {
    return (
      <div className="mt-6 rounded-xl border bg-white p-6 text-center text-[13px]" style={{ borderColor: COLORS.border }}>
        <p style={{ color: COLORS.text }}>{t("Le catalogue n'a pas pu être chargé.")}</p>
        <button
          type="button"
          onClick={() => quickAdd?.loadIndex()}
          className="mt-3 rounded-md px-4 py-2 text-[13px] font-semibold text-white"
          style={{ background: COLORS.primary }}
        >
          {t("Réessayer")}
        </button>
      </div>
    );
  }

  if (state.status !== "ready") {
    return (
      <div className="mt-5 space-y-3" aria-busy="true">
        <span className="sr-only">{t("Chargement du catalogue…")}</span>
        <div className="h-12 animate-pulse rounded-xl" style={{ background: COLORS.beige }} />
        <div className="overflow-hidden rounded-xl border bg-white" style={{ borderColor: COLORS.border }}>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t px-3 py-2.5 first:border-t-0" style={{ borderColor: COLORS.beige }}>
              <div className="h-[52px] w-[52px] animate-pulse rounded-md" style={{ background: COLORS.beige }} />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-3/4 animate-pulse rounded" style={{ background: COLORS.beige }} />
                <div className="h-3 w-1/3 animate-pulse rounded" style={{ background: COLORS.beige }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="mt-6 rounded-xl border bg-white p-6 text-center text-[13px]" style={{ borderColor: COLORS.border, color: COLORS.muted }}>
        <p>{t("Vos produits habituels apparaîtront ici après votre première commande.")}</p>
        <Link
          href="/pro/products"
          className="mt-4 inline-flex rounded-md px-4 py-2 text-[13px] font-semibold text-white"
          style={{ background: COLORS.primary }}
        >
          {t("Voir le catalogue")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={refill}
        disabled={refills.length === 0}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] bg-white text-[14px] font-bold transition active:scale-[0.99] disabled:cursor-default sm:w-auto sm:px-6"
        style={{ borderColor: COLORS.primary, color: COLORS.primary }}
      >
        {refills.length === 0 ? (
          <>
            <Check className="h-[18px] w-[18px]" strokeWidth={2.4} />
            {t("Tout est dans le panier")}
          </>
        ) : (
          <>
            <RotateCw className="h-[18px] w-[18px]" strokeWidth={2.2} />
            {t("Tout ajouter comme la dernière fois")}
          </>
        )}
      </button>

      {sections.length > 1 && (
        <div role="group" aria-label={t("Filtrer par rayon")} className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:px-0">
          {[null, ...sections].map((value) => {
            const active = section === value;
            return (
              <button
                key={value ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setSection(value)}
                className="h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold"
                style={{
                  background: active ? COLORS.primary : "#FFFFFF",
                  borderColor: active ? COLORS.primary : COLORS.border,
                  color: active ? "#FFFFFF" : COLORS.text,
                }}
              >
                {value ?? t("Tous")}
              </button>
            );
          })}
        </div>
      )}

      <div
        className="mt-3 grid overflow-hidden rounded-xl border sm:grid-cols-2"
        style={{ borderColor: COLORS.border, gap: 1, background: COLORS.border }}
      >
        {visible.map((row) => (
          <QuickAddRow
            key={`${row.product.id}:${row.usual.saleUnit}`}
            product={row.product}
            saleUnit={rowSaleUnit(row)}
            usualQuantity={row.usual.lastQuantity}
          />
        ))}
        {/* Two columns from sm up: an odd last row gets a blank partner cell. */}
        {visible.length % 2 === 1 && <div aria-hidden className="hidden bg-white sm:block" />}
      </div>
    </div>
  );
}
