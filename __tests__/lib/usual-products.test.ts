import { describe, expect, it } from "vitest";
import { buildUsualProducts, type UsualOrderInput } from "@/lib/usual-products";

const order = (
  createdAt: string,
  items: UsualOrderInput["items"],
  status = "CONFIRMED",
): UsualOrderInput => ({ createdAt, status, items });

describe("buildUsualProducts", () => {
  it("puts the most often ordered products first, then the most recent", () => {
    const usual = buildUsualProducts([
      order("2026-11-01T10:00:00Z", [
        { productId: "tomate", quantity: 2, saleUnit: "PACK" },
        { productId: "grenade", quantity: 1, saleUnit: "PACK" },
      ]),
      order("2026-11-20T10:00:00Z", [
        { productId: "grenade", quantity: 3, saleUnit: "PACK" },
        { productId: "malt", quantity: 1, saleUnit: "PACK" },
      ]),
      order("2026-11-10T10:00:00Z", [{ productId: "tomate", quantity: 4, saleUnit: "PACK" }]),
    ]);
    expect(usual.map((u) => u.productId)).toEqual(["grenade", "tomate", "malt"]);
    expect(usual[0]).toMatchObject({ lastQuantity: 3, orderCount: 2, lastOrderedAt: "2026-11-20T10:00:00Z" });
    expect(usual[1]).toMatchObject({ lastQuantity: 4, orderCount: 2 });
  });

  it("keeps cartons and units of the same product apart", () => {
    const usual = buildUsualProducts([
      order("2026-11-01T10:00:00Z", [
        { productId: "tomate", quantity: 2, saleUnit: "PACK" },
        { productId: "tomate", quantity: 6, saleUnit: "UNIT" },
      ]),
    ]);
    expect(usual).toEqual([
      expect.objectContaining({ productId: "tomate", saleUnit: "PACK", lastQuantity: 2 }),
      expect.objectContaining({ productId: "tomate", saleUnit: "UNIT", lastQuantity: 6 }),
    ]);
  });

  it("skips cancelled orders, free lines and empty quantities", () => {
    const usual = buildUsualProducts([
      order("2026-11-20T10:00:00Z", [{ productId: "baklawa", quantity: 5 }], "CANCELLED"),
      order("2026-11-10T10:00:00Z", [
        { productId: null, quantity: 1 },
        { productId: "piment", quantity: 0 },
        { productId: "malt", quantity: 1 },
      ]),
    ]);
    expect(usual).toEqual([
      { productId: "malt", saleUnit: "PACK", lastQuantity: 1, orderCount: 1, lastOrderedAt: "2026-11-10T10:00:00Z" },
    ]);
  });

  it("adds up a product listed twice on the latest order", () => {
    const usual = buildUsualProducts([
      order("2026-11-20T10:00:00Z", [
        { productId: "malt", quantity: 1, saleUnit: "PACK" },
        { productId: "malt", quantity: 2, saleUnit: "PACK" },
      ]),
      order("2026-11-01T10:00:00Z", [{ productId: "malt", quantity: 9, saleUnit: "PACK" }]),
    ]);
    expect(usual[0]).toMatchObject({ lastQuantity: 3, orderCount: 2 });
  });
});
