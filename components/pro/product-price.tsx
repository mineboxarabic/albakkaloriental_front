import { formatPackLine, formatPriceEUR } from "@/lib/catalog-pricing";
import { COLORS } from "@/lib/ui";

/**
 * The one way a pro price is written, everywhere (catalogue cards, quick add,
 * usual products, product page):
 *   - `lead="piece"` (default): the price of one piece, big, and under it the
 *     carton as "24 × 1,30 = 31,20 €". The + next to it adds a carton.
 *   - `lead="pack"`: the carton total, big, with "24 × 1,30" under it.
 * A loose unit (`saleUnit="UNIT"`) has only its piece price.
 * Callers pass `piecePrice` = the per-piece `effectivePrice`.
 */
export function ProductPrice({
  piecePrice,
  unitsPerPack,
  saleUnit = "PACK",
  lead = "piece",
  muted = false,
  fallback,
  size = "md",
}: {
  piecePrice: number;
  unitsPerPack: number;
  saleUnit?: "PACK" | "UNIT";
  lead?: "piece" | "pack";
  muted?: boolean;
  /** Shown instead of a price when there is none (e.g. "Prix sur demande"). */
  fallback?: string;
  size?: "md" | "lg";
}) {
  if (piecePrice <= 0) {
    return fallback ? (
      <span className="text-[13px] font-bold" style={{ color: COLORS.muted }}>
        {fallback}
      </span>
    ) : null;
  }

  const packLine = saleUnit === "PACK" ? formatPackLine(unitsPerPack, piecePrice) : null;
  const packTotal = piecePrice * Math.max(1, unitsPerPack);
  const showPackFirst = lead === "pack" && packLine !== null;
  const big = showPackFirst ? formatPriceEUR(packTotal) : formatPriceEUR(piecePrice);
  const small = showPackFirst ? packLine.split(" = ")[0] : packLine;
  const color = muted ? COLORS.muted : COLORS.primary;

  return (
    <span className="ltr-isolate block min-w-0 leading-tight">
      <span
        className={`block truncate font-extrabold ${size === "lg" ? "text-[24px]" : "text-[15px]"}`}
        style={{ color }}
      >
        {big}
      </span>
      {small && (
        <span className="block truncate text-[11px]" style={{ color: COLORS.muted }}>
          {small}
        </span>
      )}
    </span>
  );
}
