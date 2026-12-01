export type UsualSaleUnit = "PACK" | "UNIT";

/** A product the client keeps ordering, in the sale unit they ordered it in. */
export type UsualProduct = {
  productId: string;
  saleUnit: UsualSaleUnit;
  /** Quantity on the most recent order that had it (cartons for PACK, pieces for UNIT). */
  lastQuantity: number;
  /** How many of the read orders contained it. */
  orderCount: number;
  lastOrderedAt: string;
};

export type UsualOrderInput = {
  createdAt: string;
  status: string;
  items: Array<{
    productId: string | null;
    quantity: number;
    saleUnit?: UsualSaleUnit;
  }>;
};

/** Orders read to find a client's usual products. */
export const USUAL_ORDERS_TO_READ = 8;

/**
 * Turns a client's recent orders into the products they usually buy: most often
 * ordered first, then most recently ordered. Cancelled orders and free lines
 * (no product) are left out.
 */
export function buildUsualProducts(orders: UsualOrderInput[]): UsualProduct[] {
  const byKey = new Map<string, UsualProduct & { seenIn: Set<number>; latestIndex: number }>();
  const sorted = orders
    .map((order, index) => ({ order, index }))
    .filter(({ order }) => order.status !== "CANCELLED")
    .sort((a, b) => Date.parse(b.order.createdAt) - Date.parse(a.order.createdAt));

  for (const { order, index } of sorted) {
    for (const item of order.items) {
      if (!item.productId || !(item.quantity > 0)) continue;
      const saleUnit = item.saleUnit ?? "PACK";
      const key = `${item.productId}:${saleUnit}`;
      const existing = byKey.get(key);
      if (!existing) {
        // Newest order first, so the first sighting is the latest quantity.
        byKey.set(key, {
          productId: item.productId,
          saleUnit,
          lastQuantity: item.quantity,
          orderCount: 1,
          lastOrderedAt: order.createdAt,
          seenIn: new Set([index]),
          latestIndex: index,
        });
      } else if (!existing.seenIn.has(index)) {
        existing.seenIn.add(index);
        existing.orderCount += 1;
      } else if (index === existing.latestIndex) {
        // The same product twice on the latest order counts as one larger line.
        existing.lastQuantity += item.quantity;
      }
    }
  }

  return [...byKey.values()]
    .sort(
      (a, b) =>
        b.orderCount - a.orderCount ||
        Date.parse(b.lastOrderedAt) - Date.parse(a.lastOrderedAt),
    )
    .map(({ productId, saleUnit, lastQuantity, orderCount, lastOrderedAt }) => ({
      productId,
      saleUnit,
      lastQuantity,
      orderCount,
      lastOrderedAt,
    }));
}
