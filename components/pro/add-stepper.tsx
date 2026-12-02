"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { COLORS } from "@/lib/ui";

/**
 * The one add control of the pro portal: a plain + until the product is in the
 * cart, then "− 2 +" (the − becomes a bin at 1). No words: the buttons carry
 * their meaning in `addLabel` / `removeLabel` / `removeLastLabel` for screen readers.
 */
export function AddStepper({
  qty,
  onAdd,
  onRemove,
  canAdd,
  addLabel,
  removeLabel,
  removeLastLabel,
  groupLabel,
  size = "md",
}: {
  qty: number;
  onAdd: () => void;
  onRemove: () => void;
  canAdd: boolean;
  addLabel: string;
  removeLabel: string;
  removeLastLabel: string;
  groupLabel: string;
  size?: "md" | "lg";
}) {
  const h = size === "lg" ? "h-12" : "h-11";
  const background = canAdd ? COLORS.primary : "#A8A39A";

  if (qty <= 0) {
    return (
      <button
        type="button"
        onClick={onAdd}
        disabled={!canAdd}
        aria-label={addLabel}
        className={`grid ${h} ${size === "lg" ? "w-12" : "w-11"} shrink-0 place-items-center rounded-[10px] text-white transition-transform active:scale-90 disabled:cursor-not-allowed disabled:active:scale-100`}
        style={{ background }}
      >
        <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} />
      </button>
    );
  }

  return (
    <div role="group" aria-label={groupLabel} className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={onRemove}
        aria-label={qty <= 1 ? removeLastLabel : removeLabel}
        className={`grid ${h} w-10 place-items-center rounded-[10px] border bg-white transition-transform active:scale-90`}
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
        onClick={onAdd}
        disabled={!canAdd}
        aria-label={addLabel}
        className={`grid ${h} w-10 place-items-center rounded-[10px] text-white transition-transform active:scale-90 disabled:cursor-not-allowed disabled:active:scale-100`}
        style={{ background }}
      >
        <Plus className="h-4 w-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}
