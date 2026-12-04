"use client";

import { SaleUnitAdd } from "@/components/pro/sale-unit-add";
import { ProductPrice } from "@/components/pro/product-price";
import { useLanguage } from "@/components/language-provider";
import { resolveProPrice } from "@/lib/catalog-pricing";

type Props = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsPerPack: number;
  baseUnit?: string;
  /** Per-piece price for this client (`effectivePrice`). */
  piecePrice: number;
  isOutOfStock: boolean;
  availableStock?: number | null;
};

/**
 * The bottom of a catalogue card: the price on the left, the + on the right.
 * The + adds a carton; loose units are chosen on the product page.
 */
export function ProProductCardActions({
  productId,
  name,
  imageUrl,
  unitsPerPack,
  baseUnit = "PIECE",
  piecePrice,
  isOutOfStock,
  availableStock,
}: Props) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
      <div className="min-w-[68px] flex-1">
        <ProductPrice
          piecePrice={piecePrice}
          unitsPerPack={unitsPerPack}
          muted={isOutOfStock}
          fallback={isOutOfStock ? t("En rupture") : t("Prix sur demande")}
        />
      </div>
      <div className="ms-auto">
        <SaleUnitAdd
          product={{
            productId,
            name,
            imageUrl,
            unitsPerPack,
            isOutOfStock,
            availableStock,
          }}
          saleUnit="PACK"
          price={resolveProPrice(
            { effectivePrice: piecePrice, unitsPerPack },
            "PACK",
          )}
          baseUnit={baseUnit}
        />
      </div>
    </div>
  );
}
