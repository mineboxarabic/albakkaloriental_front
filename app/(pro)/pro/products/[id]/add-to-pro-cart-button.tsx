"use client";
import { TranslatedText } from "@/components/translated-text";

import Link from "next/link";
import { Lock } from "lucide-react";
import { supportsUnitSale } from "@/lib/catalog-pricing";
import { COLORS } from "@/lib/ui";
import { useLanguage } from "@/components/language-provider";
import { SaleUnitBlock } from "@/components/pro/sale-unit-block";

type Props = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsPerPack: number;
  pricing: { effectivePrice: number; unitsPerPack: number; unitSellingPrice: number | null };
  isOutOfStock?: boolean;
  availableStock?: number | null;
  baseUnit?: string;
  authenticated?: boolean;
};

/**
 * What a client sees to buy a product: one block per way of buying it (the
 * carton, and the unit when the product can be sold loose). Each block adds
 * straight to the cart.
 */
export function AddToProCartButton({
  productId,
  name,
  imageUrl,
  unitsPerPack,
  pricing,
  isOutOfStock = false,
  availableStock = null,
  baseUnit = "PIECE",
  authenticated = true,
}: Props) {
  const { t } = useLanguage();
  const allowsUnit = supportsUnitSale(pricing);
  // A product without a price (0 €) cannot be ordered; staff have to price it first.
  const hasPrice = pricing.effectivePrice > 0;
  const lineProduct = { productId, name, imageUrl, unitsPerPack, isOutOfStock, availableStock };

  if (!authenticated) {
    return (
      <div className="flex flex-col gap-4">
        <div
          className="flex items-center gap-3 rounded-sm border px-4 py-3"
          style={{ borderColor: COLORS.border, background: "#FAF8F2" }}
        >
          <Lock
            className="h-5 w-5 shrink-0"
            strokeWidth={2}
            style={{ color: COLORS.primary }}
          />
          <p className="text-[13px] font-medium" style={{ color: COLORS.text }}>
            <TranslatedText
              value={
                "Connectez-vous à votre compte professionnel pour voir les prix et commander."
              }
            />{" "}
          </p>
        </div>
        <Link
          href={`/pro/login?next=/pro/products/${productId}`}
          className="grid h-12 place-items-center rounded-sm text-[13px] font-bold uppercase tracking-[0.12em] text-white shadow-md transition active:scale-[0.98]"
          style={{ background: COLORS.primary }}
        >
          <TranslatedText value={"Se connecter"} />{" "}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {!hasPrice ? (
        <div
          className="flex flex-col gap-1 rounded-sm border px-4 py-3"
          style={{ borderColor: COLORS.border, background: "#FAF8F2" }}
        >
          <span className="text-[15px] font-extrabold" style={{ color: COLORS.text }}>
            <TranslatedText value={"Prix sur demande"} />
          </span>
          <span className="text-[12px]" style={{ color: COLORS.muted }}>
            <TranslatedText value={"Contactez-nous pour commander ce produit."} />
          </span>
        </div>
      ) : isOutOfStock ? (
        <div
          className="grid h-12 place-items-center rounded-sm text-[13px] font-bold uppercase tracking-[0.12em] text-white"
          style={{ background: "#999" }}
        >
          <TranslatedText value={"Produit en rupture"} />{" "}
        </div>
      ) : (
        <>
          <SaleUnitBlock
            product={lineProduct}
            saleUnit="PACK"
            piecePrice={pricing.effectivePrice}
            baseUnit={baseUnit}
            label={allowsUnit ? t("Par carton") : undefined}
          />
          {allowsUnit && (
            <SaleUnitBlock
              product={lineProduct}
              saleUnit="UNIT"
              piecePrice={pricing.effectivePrice}
              baseUnit={baseUnit}
              label={t("À l'unité")}
            />
          )}
        </>
      )}
    </div>
  );
}
