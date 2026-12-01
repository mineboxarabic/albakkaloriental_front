import type { UsualProduct } from "@/lib/usual-products";

/**
 * One catalogue product as the quick-add search keeps it in the browser: the
 * fields search ranks on, plus what a row needs to show a price and add it.
 */
export type QuickAddProduct = {
  id: string;
  name: string;
  nameFr?: string;
  nameAr?: string | null;
  sku: string;
  supplierReferences: string[];
  marques: string[];
  tags: string[];
  category: string;
  categoryAr?: string | null;
  categoryLabel: string;
  subcategory?: string | null;
  subcategoryAr?: string | null;
  imageUrl: string | null;
  unitsPerPack: number;
  baseUnit: string;
  /** Per-piece price for this client, already resolved by the back end. */
  effectivePrice: number;
  isOutOfStock: boolean;
  availableStock: number | null;
};

export type QuickAddIndex = {
  products: QuickAddProduct[];
  /** The client's usual products, most often ordered first. */
  usual: UsualProduct[];
};

/** Usual products kept in the index (the page lists them all, the catalogue a few). */
export const USUAL_PRODUCTS_LIMIT = 60;

/** Matches shown at once in the quick-add search. */
export const QUICK_ADD_RESULT_LIMIT = 40;

export function toQuickAddProduct(product: {
  id: string;
  name: string;
  nameFr?: string;
  nameAr?: string | null;
  sku: string;
  supplierReferences?: string[];
  marques: string[];
  tags?: string[];
  category: string;
  categoryAr?: string | null;
  categoryLabel?: string;
  subcategory?: string | null;
  subcategoryAr?: string | null;
  imageUrl: string | null;
  unitsPerPack: number;
  baseUnit: string;
  effectivePrice: number;
  isOutOfStock: boolean;
  availableStock: number | null;
}): QuickAddProduct {
  return {
    id: product.id,
    name: product.name,
    nameFr: product.nameFr,
    nameAr: product.nameAr ?? null,
    sku: product.sku,
    supplierReferences: product.supplierReferences ?? [],
    marques: product.marques,
    tags: product.tags ?? [],
    category: product.category,
    categoryAr: product.categoryAr ?? null,
    categoryLabel: product.categoryLabel || product.category,
    subcategory: product.subcategory ?? null,
    subcategoryAr: product.subcategoryAr ?? null,
    imageUrl: product.imageUrl,
    unitsPerPack: product.unitsPerPack,
    baseUnit: product.baseUnit,
    effectivePrice: product.effectivePrice,
    isOutOfStock: product.isOutOfStock,
    availableStock: product.availableStock,
  };
}

/** Usual products that are still in the catalogue, paired with their product. */
export function resolveUsualProducts(
  index: QuickAddIndex,
): Array<{ usual: UsualProduct; product: QuickAddProduct }> {
  const byId = new Map(index.products.map((p) => [p.id, p]));
  return index.usual.flatMap((usual) => {
    const product = byId.get(usual.productId);
    return product ? [{ usual, product }] : [];
  });
}
