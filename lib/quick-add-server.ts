import "server-only";
import { getProOrderById, getProOrders } from "@/actions/pro-me";
import { getProducts } from "@/lib/catalog";
import type { Language } from "@/lib/language";
import {
  USUAL_PRODUCTS_LIMIT,
  toQuickAddProduct,
  type QuickAddIndex,
} from "@/lib/quick-add";
import {
  USUAL_ORDERS_TO_READ,
  buildUsualProducts,
  type UsualProduct,
} from "@/lib/usual-products";

/** The client's usual products, read from their most recent orders. */
export async function getProUsualProducts(): Promise<UsualProduct[]> {
  const list = await getProOrders();
  if (!list.ok) return [];
  const recent = list.orders
    .filter((order) => order.status !== "CANCELLED")
    .slice(0, USUAL_ORDERS_TO_READ);
  const details = await Promise.all(recent.map((order) => getProOrderById(order.id)));
  return buildUsualProducts(
    details.flatMap((result) =>
      result.ok
        ? [
            {
              createdAt: result.order.createdAt,
              status: result.order.status,
              items: result.order.items,
            },
          ]
        : [],
    ),
  );
}

/**
 * Everything the quick-add search needs, loaded once by the browser: the
 * catalogue with this client's prices, and the products they usually order.
 * Null when the catalogue could not be read.
 */
export async function getQuickAddIndex(language: Language): Promise<QuickAddIndex | null> {
  const [{ products, backendDown }, usual] = await Promise.all([
    getProducts({ audience: "pro", language }),
    getProUsualProducts(),
  ]);
  if (backendDown) return null;
  const inCatalogue = new Set(products.map((p) => p.id));
  return {
    products: products.map(toQuickAddProduct),
    usual: usual.filter((u) => inCatalogue.has(u.productId)).slice(0, USUAL_PRODUCTS_LIMIT),
  };
}
