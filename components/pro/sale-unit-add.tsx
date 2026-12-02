"use client";

import { Plus } from "lucide-react";
import type { CartSaleUnit } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { AddStepper } from "@/components/pro/add-stepper";
import {
  useSaleUnitLine,
  type SaleUnitLineProduct,
} from "@/components/pro/use-sale-unit-line";
import { COLORS, buildUnitLabel } from "@/lib/ui";

/**
 * The add control of one product in one sale unit, wired to the cart: a + that
 * becomes "− n +". It is the only add button in the pro portal (catalogue
 * cards, quick add, usual products, product page), so a tap behaves the same
 * everywhere and always updates the same cart line.
 *
 * `price` is the price of one sale unit (a carton for PACK, a piece for UNIT).
 * `startQuantity` (> 1) makes the first tap add that many ("+ 3": the quantity
 * of the client's last order).
 */
export function SaleUnitAdd({
  product,
  saleUnit,
  price,
  baseUnit = "PIECE",
  size = "md",
  startQuantity,
}: {
  product: SaleUnitLineProduct;
  saleUnit: CartSaleUnit;
  price: number;
  baseUnit?: string;
  size?: "md" | "lg";
  startQuantity?: number;
}) {
  const { t, language } = useLanguage();
  const { qty, canAdd, purchasable, cap, add, remove, setQuantity } = useSaleUnitLine(
    product,
    saleUnit,
    price,
  );
  if (!purchasable) return null;

  const isPack = saleUnit === "PACK";
  const unitWord = (count: number) =>
    isPack
      ? t(count > 1 ? "cartons" : "carton")
      : baseUnit === "PIECE"
        ? t(count > 1 ? "unités" : "unité")
        : buildUnitLabel(baseUnit, true, language);

  if (qty === 0 && startQuantity && startQuantity > 1) {
    return (
      <button
        type="button"
        onClick={() => setQuantity(Math.min(cap, startQuantity))}
        disabled={!canAdd}
        aria-label={t("Ajouter {quantity} au panier", {
          quantity: `${startQuantity} ${unitWord(startQuantity)}`,
        })}
        className="flex h-11 shrink-0 items-center gap-1 rounded-[10px] px-3 text-[13px] font-bold text-white transition-transform active:scale-95 disabled:cursor-not-allowed"
        style={{ background: canAdd ? COLORS.primary : "#A8A39A" }}
      >
        <Plus className="h-4 w-4" strokeWidth={2.8} />
        <span className="tabular-nums">{startQuantity}</span>
      </button>
    );
  }

  return (
    <AddStepper
      qty={qty}
      onAdd={add}
      onRemove={remove}
      canAdd={canAdd}
      size={size}
      groupLabel={product.name}
      addLabel={isPack ? t("Ajouter un carton au devis") : t("Ajouter une unité au devis")}
      removeLabel={isPack ? t("Retirer un carton") : t("Retirer une unité")}
      removeLastLabel={t("Retirer du devis")}
    />
  );
}
