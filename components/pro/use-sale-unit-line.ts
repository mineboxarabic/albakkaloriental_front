"use client";

import { useCart, type CartSaleUnit } from "@/components/cart-context";

export const MAX_LINE_QTY = 999;

export type SaleUnitLineProduct = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsPerPack: number;
  isOutOfStock: boolean;
  availableStock?: number | null;
};

/** The most of one sale unit the stock allows (cartons for PACK, pieces for UNIT). */
export function maxQuantityFor(
  saleUnit: CartSaleUnit,
  unitsPerPack: number,
  availableStock: number | null | undefined,
): number {
  const stock = availableStock ?? null;
  const max =
    stock === null
      ? MAX_LINE_QTY
      : saleUnit === "PACK"
        ? unitsPerPack <= 0
          ? MAX_LINE_QTY
          : Math.floor(stock / unitsPerPack)
        : stock;
  return Math.min(MAX_LINE_QTY, Math.max(max, 0));
}

/**
 * One product in one sale unit, as a cart line: its quantity and the actions
 * that change it. Shared by the catalogue cards, quick add and usual products,
 * so a tap anywhere updates the same line.
 */
export function useSaleUnitLine(
  product: SaleUnitLineProduct,
  saleUnit: CartSaleUnit,
  price: number,
) {
  const { items, addItem, updateQty } = useCart();
  const line = items.find((i) => i.productId === product.productId && i.saleUnit === saleUnit);
  const qty = line?.quantity ?? 0;
  const purchasable = price > 0 && !product.isOutOfStock;
  const cap = maxQuantityFor(saleUnit, product.unitsPerPack, product.availableStock);
  const canAdd = purchasable && qty < cap;

  /** Sets the line to `next` (clamped to the stock); 0 removes it. */
  const setQuantity = (next: number) => {
    const target = Math.max(0, Math.min(cap, Math.floor(next)));
    if (target === qty) return;
    if (target > qty && !purchasable) return;
    if (line) {
      void updateQty(line.lineId, target);
      return;
    }
    if (target > 0) {
      void addItem(
        {
          productId: product.productId,
          name: product.name,
          imageUrl: product.imageUrl,
          unitPrice: price,
          saleUnit,
          unitsPerPack: product.unitsPerPack,
        },
        target,
      );
    }
  };

  return {
    line,
    qty,
    cap,
    purchasable,
    canAdd,
    setQuantity,
    add: () => {
      if (canAdd) setQuantity(qty + 1);
    },
    remove: () => {
      if (line) void updateQty(line.lineId, qty - 1);
    },
  };
}
