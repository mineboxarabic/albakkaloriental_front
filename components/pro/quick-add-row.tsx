"use client";

import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { CartSaleUnit } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { useSaleUnitLine } from "@/components/pro/use-sale-unit-line";
import { formatPriceEUR, resolveProPrice, supportsUnitSale } from "@/lib/catalog-pricing";
import type { QuickAddProduct } from "@/lib/quick-add";
import { COLORS, buildQuantityLabel, buildUnitLabel, productImage } from "@/lib/ui";

// Opaque, so it reads the same on any background (lists draw their dividers behind rows).
const IN_CART_BG = "#F0F4EA";

/**
 * A compact product line for phones: photo, name, packaging, price and a +
 * that turns into a stepper once the product is in the cart.
 */
export function QuickAddRow({
  product,
  saleUnit,
  usualQuantity,
  showSku = false,
}: {
  product: QuickAddProduct;
  saleUnit: CartSaleUnit;
  /** Quantity of the client's last order: shown, and added in one tap. */
  usualQuantity?: number;
  showSku?: boolean;
}) {
  const { t, language } = useLanguage();
  // A product sold only whole is added whole, whatever the chosen mode.
  const unit: CartSaleUnit =
    saleUnit === "UNIT" &&
    supportsUnitSale({ unitsPerPack: product.unitsPerPack, unitSellingPrice: null })
      ? "UNIT"
      : "PACK";
  const isPack = unit === "PACK";
  const price = resolveProPrice(product, unit);
  const { qty, purchasable, canAdd, cap, add, remove, setQuantity } = useSaleUnitLine(
    {
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      unitsPerPack: product.unitsPerPack,
      isOutOfStock: product.isOutOfStock,
      availableStock: product.availableStock,
    },
    unit,
    price,
  );

  const unitWord = (count: number) =>
    isPack
      ? t(count > 1 ? "cartons" : "carton")
      : product.baseUnit === "PIECE"
        ? t(count > 1 ? "unités" : "unité")
        : buildUnitLabel(product.baseUnit, true, language);
  const packaging = isPack
    ? product.unitsPerPack > 1
      ? t("Carton de {quantity}", {
          quantity: buildQuantityLabel(product.unitsPerPack, product.baseUnit, true, language),
        })
      : buildUnitLabel(product.baseUnit, true, language)
    : t("À l'unité");
  const meta = [packaging, showSku ? product.sku : null].filter(Boolean).join(" · ");
  const usual =
    usualQuantity && usualQuantity > 0
      ? t("Dernière fois : {quantity}", { quantity: `${usualQuantity} ${unitWord(usualQuantity)}` })
      : null;
  const addLabel = isPack ? t("Ajouter un carton au devis") : t("Ajouter une unité au devis");
  const removeLabel =
    qty <= 1 ? t("Retirer du devis") : isPack ? t("Retirer un carton") : t("Retirer une unité");

  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 transition-colors"
      style={{ background: qty > 0 ? IN_CART_BG : "#FFFFFF" }}
    >
      <Image
        src={productImage(product.imageUrl)}
        alt=""
        width={52}
        height={52}
        sizes="52px"
        className="h-[52px] w-[52px] shrink-0 rounded-md border bg-white object-contain"
        style={{ borderColor: COLORS.beige }}
      />
      <div className="min-w-0 flex-1 leading-tight">
        <div
          className="line-clamp-2 text-[13px] font-semibold"
          style={{ color: product.isOutOfStock ? COLORS.muted : COLORS.text }}
        >
          {product.name}
        </div>
        {meta && (
          <div className="mt-0.5 truncate text-[11px]" style={{ color: COLORS.muted }}>
            {meta}
          </div>
        )}
        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
          <span
            className="ltr-isolate text-[14px] font-extrabold"
            style={{ color: purchasable ? COLORS.primary : COLORS.muted }}
          >
            {price > 0 ? formatPriceEUR(price) : t("Prix sur demande")}
          </span>
          {usual && (
            <span className="text-[11px] font-semibold" style={{ color: COLORS.primary }}>
              {usual}
            </span>
          )}
        </div>
      </div>

      {product.isOutOfStock ? (
        <span
          className="shrink-0 rounded-sm px-1.5 py-1 text-[10px] font-bold tracking-[0.08em] text-white"
          style={{ background: COLORS.red }}
        >
          {t("RUPTURE")}
        </span>
      ) : !purchasable ? null : qty > 0 ? (
        <div role="group" aria-label={product.name} className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={remove}
            aria-label={removeLabel}
            className="grid h-11 w-10 place-items-center rounded-md border bg-white transition-transform active:scale-90"
            style={{ borderColor: COLORS.primary, color: COLORS.primary }}
          >
            {qty <= 1 ? (
              <Trash2 className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <Minus className="h-4 w-4" strokeWidth={2.6} />
            )}
          </button>
          <output
            aria-live="polite"
            className="min-w-[30px] text-center text-[16px] font-extrabold tabular-nums"
            style={{ color: COLORS.primary }}
          >
            {qty}
          </output>
          <button
            type="button"
            onClick={add}
            disabled={!canAdd}
            aria-label={addLabel}
            className="grid h-11 w-10 place-items-center rounded-md text-white transition-transform active:scale-90 disabled:cursor-not-allowed"
            style={{ background: canAdd ? COLORS.primary : "#A8A39A" }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
          </button>
        </div>
      ) : usualQuantity && usualQuantity > 0 ? (
        <button
          type="button"
          onClick={() => setQuantity(Math.min(cap, usualQuantity))}
          disabled={!canAdd}
          aria-label={t("Ajouter {quantity} au panier", {
            quantity: `${usualQuantity} ${unitWord(usualQuantity)}`,
          })}
          className="flex h-11 shrink-0 items-center gap-1 rounded-md px-3 text-[13px] font-bold text-white transition-transform active:scale-95 disabled:cursor-not-allowed"
          style={{ background: canAdd ? COLORS.primary : "#A8A39A" }}
        >
          <Plus className="h-4 w-4" strokeWidth={2.8} />
          <span className="tabular-nums">{usualQuantity}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={add}
          disabled={!canAdd}
          aria-label={addLabel}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white transition-transform active:scale-90 disabled:cursor-not-allowed"
          style={{ background: canAdd ? COLORS.primary : "#A8A39A" }}
        >
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} />
        </button>
      )}
    </div>
  );
}
