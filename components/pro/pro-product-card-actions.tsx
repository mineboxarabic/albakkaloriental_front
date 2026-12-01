"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartSaleUnit } from "@/components/cart-context";
import { useSaleUnitLine } from "@/components/pro/use-sale-unit-line";
import { useLanguage } from "@/components/language-provider";
import { COLORS, buildUnitLabel } from "@/lib/ui";
import { formatPriceEUR } from "@/lib/catalog-pricing";

type Props = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsPerPack: number;
  baseUnit?: string;
  packPrice: number;
  unitPrice: number | null;
  isOutOfStock: boolean;
  availableStock?: number | null;
};

// Tint for a sale unit that is already in the quote.
const IN_QUOTE_BG = "rgba(63, 86, 31, 0.07)";

/**
 * One row per sale unit (carton first, then unit, matching the cart and
 * product page). The + button adds; once the line exists the row becomes a
 * stepper with + in the same place, so repeated taps keep adding.
 */
export function ProProductCardActions({
  productId,
  name,
  imageUrl,
  unitsPerPack,
  baseUnit = "PIECE",
  packPrice,
  unitPrice,
  isOutOfStock,
  availableStock,
}: Props) {
  const { t } = useLanguage();

  return (
    <div
      className="divide-y divide-[#DDD8CC] overflow-hidden rounded-sm border"
      style={{ borderColor: COLORS.border }}
    >
      <SaleUnitRow
        saleUnit="PACK"
        label={t("Par carton")}
        price={packPrice}
        emphasis
        {...{ productId, name, imageUrl, unitsPerPack, baseUnit, isOutOfStock, availableStock }}
      />
      {unitPrice !== null && (
        <SaleUnitRow
          saleUnit="UNIT"
          label={t("À l'unité")}
          price={unitPrice}
          {...{ productId, name, imageUrl, unitsPerPack, baseUnit, isOutOfStock, availableStock }}
        />
      )}
    </div>
  );
}

function SaleUnitRow({
  saleUnit,
  label,
  price,
  emphasis = false,
  productId,
  name,
  imageUrl,
  unitsPerPack,
  baseUnit,
  isOutOfStock,
  availableStock,
}: {
  saleUnit: CartSaleUnit;
  label: string;
  price: number;
  emphasis?: boolean;
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsPerPack: number;
  baseUnit: string;
  isOutOfStock: boolean;
  availableStock?: number | null;
}) {
  const { t, language } = useLanguage();
  const { line, qty, purchasable, canAdd, add, remove } = useSaleUnitLine(
    { productId, name, imageUrl, unitsPerPack, isOutOfStock, availableStock },
    saleUnit,
    price,
  );
  const isPack = saleUnit === "PACK";

  const addLabel = isPack ? t("Ajouter un carton au devis") : t("Ajouter une unité au devis");
  const lessLabel =
    qty <= 1 ? t("Retirer du devis") : isPack ? t("Retirer un carton") : t("Retirer une unité");
  const unitWord = isPack
    ? t(qty > 1 ? "cartons" : "carton")
    : baseUnit === "PIECE"
      ? t(qty > 1 ? "unités" : "unité")
      : buildUnitLabel(baseUnit, true, language);

  const plusButton = (
    <button
      type="button"
      onClick={add}
      disabled={!canAdd}
      aria-label={purchasable ? addLabel : t("En rupture")}
      className="grid h-9 w-8 shrink-0 place-items-center rounded-sm text-white transition-[transform,background-color] active:scale-90 disabled:cursor-not-allowed disabled:active:scale-100 sm:w-9"
      style={{ background: canAdd ? COLORS.primary : "#A8A39A" }}
    >
      <Plus className="h-4 w-4" strokeWidth={2.6} />
    </button>
  );

  if (line && qty > 0) {
    return (
      <div
        role="group"
        aria-label={`${label} · ${name}`}
        className="flex min-h-12 items-center gap-1 py-1.5 pe-1.5 ps-1.5 sm:gap-1.5"
        style={{ background: IN_QUOTE_BG }}
      >
        <button
          type="button"
          onClick={remove}
          aria-label={lessLabel}
          className="grid h-9 w-8 shrink-0 place-items-center rounded-sm border bg-white transition-transform active:scale-90 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-90 sm:w-9"
          style={{ borderColor: COLORS.primary, color: COLORS.primary }}
        >
          {qty <= 1 ? (
            <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
          ) : (
            <Minus className="h-4 w-4" strokeWidth={2.6} />
          )}
        </button>
        <output aria-live="polite" className="min-w-0 flex-1 text-center leading-none">
          <span className="block text-[16px] font-extrabold tabular-nums" style={{ color: COLORS.primary }}>
            {qty}
          </span>
          <span className="mt-0.5 block truncate text-[10px] font-semibold sm:text-[10.5px]" style={{ color: COLORS.muted }}>
            {unitWord}
          </span>
        </output>
        {plusButton}
      </div>
    );
  }

  return (
    <div className="flex min-h-12 items-center gap-2 bg-white py-1.5 pe-1.5 ps-2.5">
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[10.5px] font-semibold" style={{ color: COLORS.muted }}>
          {label}
        </div>
        <div
          className="ltr-isolate truncate text-[15px] font-extrabold"
          style={{ color: purchasable ? (emphasis ? COLORS.primary : COLORS.text) : COLORS.muted }}
        >
          {price > 0 ? formatPriceEUR(price) : isOutOfStock ? t("En rupture") : t("Prix sur demande")}
        </div>
      </div>
      {/* No price yet (0 €): nothing to add until staff price the product. */}
      {!isOutOfStock && price > 0 && plusButton}
    </div>
  );
}
