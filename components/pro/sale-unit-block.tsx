"use client";

import { SaleUnitAdd } from "@/components/pro/sale-unit-add";
import { ProductPrice } from "@/components/pro/product-price";
import { useSaleUnitLine, type SaleUnitLineProduct } from "@/components/pro/use-sale-unit-line";
import { useLanguage } from "@/components/language-provider";
import { resolveProPrice } from "@/lib/catalog-pricing";
import { COLORS } from "@/lib/ui";

// Tint for a sale unit that is already in the cart.
const IN_CART_BG = "#F0F4EA";

/**
 * One way to buy a product, as a block of the product page: its price on the
 * left, the shared add control on the right. A product sold by the carton and
 * by the unit gets two blocks, so both choices are visible and nobody adds
 * units by mistake.
 */
export function SaleUnitBlock({
  product,
  saleUnit,
  piecePrice,
  baseUnit,
  label,
}: {
  product: SaleUnitLineProduct;
  saleUnit: "PACK" | "UNIT";
  piecePrice: number;
  baseUnit?: string;
  label?: string;
}) {
  const { t } = useLanguage();
  const price = resolveProPrice(
    { effectivePrice: piecePrice, unitsPerPack: product.unitsPerPack },
    saleUnit,
  );
  const { qty, canAdd } = useSaleUnitLine(product, saleUnit, price);
  const isPack = saleUnit === "PACK";

  return (
    <section
      aria-label={label ?? product.name}
      className="rounded-[14px] border px-4 py-3 transition-colors"
      style={{
        borderColor: isPack ? COLORS.primary : COLORS.border,
        borderWidth: isPack ? 1.5 : 1,
        background: qty > 0 ? IN_CART_BG : "#FFFFFF",
      }}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {label && (
            <div className="mb-0.5 text-[12px] font-semibold" style={{ color: COLORS.muted }}>
              {label}
            </div>
          )}
          <ProductPrice
            piecePrice={piecePrice}
            unitsPerPack={product.unitsPerPack}
            saleUnit={saleUnit}
            lead={isPack ? "pack" : "piece"}
            size="lg"
          />
        </div>
        <SaleUnitAdd
          product={product}
          saleUnit={saleUnit}
          price={price}
          baseUnit={baseUnit}
          size="lg"
        />
      </div>
      {qty > 0 && !canAdd && (
        <p className="mt-2 text-[11.5px]" style={{ color: COLORS.muted }}>
          {t("Stock maximum atteint")}
        </p>
      )}
    </section>
  );
}
