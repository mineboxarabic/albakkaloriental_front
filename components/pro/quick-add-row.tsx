"use client";

import Image from "next/image";
import type { CartSaleUnit } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { ProductPrice } from "@/components/pro/product-price";
import { SaleUnitAdd } from "@/components/pro/sale-unit-add";
import { resolveProPrice, supportsUnitSale } from "@/lib/catalog-pricing";
import type { QuickAddProduct } from "@/lib/quick-add";
import { COLORS, buildUnitLabel, productImage } from "@/lib/ui";
import { useSaleUnitLine } from "@/components/pro/use-sale-unit-line";

// Opaque, so it reads the same on any background (lists draw their dividers behind rows).
const IN_CART_BG = "#F0F4EA";

/**
 * A compact product line for phones: photo, name, price and the shared add
 * control. `saleUnit` is what the + adds (a carton, or a loose unit when the
 * client usually orders by the unit).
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
  // A product sold only whole is added whole, whatever was asked.
  const unit: CartSaleUnit =
    saleUnit === "UNIT" &&
    supportsUnitSale({ unitsPerPack: product.unitsPerPack, unitSellingPrice: null })
      ? "UNIT"
      : "PACK";
  const isPack = unit === "PACK";
  const price = resolveProPrice(product, unit);
  const lineProduct = {
    productId: product.id,
    name: product.name,
    imageUrl: product.imageUrl,
    unitsPerPack: product.unitsPerPack,
    isOutOfStock: product.isOutOfStock,
    availableStock: product.availableStock,
  };
  const { qty } = useSaleUnitLine(lineProduct, unit, price);

  const unitWord = (count: number) =>
    isPack
      ? t(count > 1 ? "cartons" : "carton")
      : product.baseUnit === "PIECE"
        ? t(count > 1 ? "unités" : "unité")
        : buildUnitLabel(product.baseUnit, true, language);
  const usual =
    usualQuantity && usualQuantity > 0
      ? t("Dernière fois : {quantity}", { quantity: `${usualQuantity} ${unitWord(usualQuantity)}` })
      : null;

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
        {showSku && (
          <div className="mt-0.5 truncate text-[11px]" style={{ color: COLORS.muted }}>
            {product.sku}
          </div>
        )}
        <div className="mt-0.5">
          <ProductPrice
            piecePrice={product.effectivePrice}
            unitsPerPack={product.unitsPerPack}
            saleUnit={unit}
            muted={product.isOutOfStock}
            fallback={t("Prix sur demande")}
          />
        </div>
        {usual && (
          <div className="mt-0.5 text-[11px] font-semibold" style={{ color: COLORS.primary }}>
            {usual}
          </div>
        )}
      </div>

      {product.isOutOfStock ? (
        <span
          className="shrink-0 rounded-sm px-1.5 py-1 text-[10px] font-bold tracking-[0.08em] text-white"
          style={{ background: COLORS.red }}
        >
          {t("RUPTURE")}
        </span>
      ) : (
        <SaleUnitAdd
          product={lineProduct}
          saleUnit={unit}
          price={price}
          baseUnit={product.baseUnit}
          startQuantity={usualQuantity}
        />
      )}
    </div>
  );
}
