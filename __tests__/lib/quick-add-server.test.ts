// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getProOrders: vi.fn(),
  getProOrderById: vi.fn(),
  getProducts: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/actions/pro-me", () => ({
  getProOrders: mocks.getProOrders,
  getProOrderById: mocks.getProOrderById,
}));
vi.mock("@/lib/catalog", () => ({ getProducts: mocks.getProducts }));

import { getProUsualProducts, getQuickAddIndex } from "@/lib/quick-add-server";

const product = (id: string) => ({
  id,
  name: id,
  sku: id.toUpperCase(),
  category: "Boissons",
  categoryLabel: "Boissons",
  marques: [],
  imageUrl: null,
  unitsPerPack: 24,
  baseUnit: "PIECE",
  effectivePrice: 1.3,
  isOutOfStock: false,
  availableStock: 100,
});

const detail = (id: string, createdAt: string, items: Array<{ productId: string; quantity: number }>) => ({
  ok: true,
  order: { id, createdAt, status: "CONFIRMED", items: items.map((i) => ({ ...i, saleUnit: "PACK" })) },
});

beforeEach(() => {
  mocks.getProOrders.mockReset();
  mocks.getProOrderById.mockReset();
  mocks.getProducts.mockReset();
});

describe("getProUsualProducts", () => {
  it("reads only the most recent orders that were not cancelled", async () => {
    mocks.getProOrders.mockResolvedValue({
      ok: true,
      orders: [
        { id: "cancelled", status: "CANCELLED" },
        ...Array.from({ length: 10 }, (_, i) => ({ id: `o${i}`, status: "CONFIRMED" })),
      ],
    });
    mocks.getProOrderById.mockImplementation(async (id: string) =>
      detail(id, "2026-11-01T10:00:00Z", [{ productId: "grenade", quantity: 2 }]),
    );
    const usual = await getProUsualProducts();
    expect(mocks.getProOrderById).toHaveBeenCalledTimes(8);
    expect(mocks.getProOrderById).not.toHaveBeenCalledWith("cancelled");
    expect(usual).toEqual([expect.objectContaining({ productId: "grenade", orderCount: 8 })]);
  });

  it("returns nothing when the orders cannot be read", async () => {
    mocks.getProOrders.mockResolvedValue({ ok: false, error: "Unauthorized" });
    expect(await getProUsualProducts()).toEqual([]);
  });

  it("ignores an order whose detail fails", async () => {
    mocks.getProOrders.mockResolvedValue({ ok: true, orders: [{ id: "a", status: "CONFIRMED" }, { id: "b", status: "PENDING" }] });
    mocks.getProOrderById.mockImplementation(async (id: string) =>
      id === "a" ? { ok: false, error: "boom" } : detail("b", "2026-11-02T10:00:00Z", [{ productId: "malt", quantity: 1 }]),
    );
    expect(await getProUsualProducts()).toEqual([expect.objectContaining({ productId: "malt" })]);
  });
});

describe("getQuickAddIndex", () => {
  it("keeps only usual products that are still in the catalogue", async () => {
    mocks.getProducts.mockResolvedValue({ products: [product("grenade")], backendDown: false });
    mocks.getProOrders.mockResolvedValue({ ok: true, orders: [{ id: "a", status: "CONFIRMED" }] });
    mocks.getProOrderById.mockResolvedValue(
      detail("a", "2026-11-02T10:00:00Z", [
        { productId: "grenade", quantity: 2 },
        { productId: "gone", quantity: 1 },
      ]),
    );
    const index = await getQuickAddIndex("fr");
    expect(index?.products).toEqual([expect.objectContaining({ id: "grenade", effectivePrice: 1.3, supplierReferences: [] })]);
    expect(index?.usual.map((u) => u.productId)).toEqual(["grenade"]);
  });

  it("returns null when the catalogue is down", async () => {
    mocks.getProducts.mockResolvedValue({ products: [], backendDown: true });
    mocks.getProOrders.mockResolvedValue({ ok: false, error: "x" });
    expect(await getQuickAddIndex("fr")).toBeNull();
  });
});
