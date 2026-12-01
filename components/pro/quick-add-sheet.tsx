"use client";

import { useDeferredValue, useMemo, useState, type KeyboardEvent } from "react";
import { ChevronLeft, Loader2, Search, ShoppingCart, X } from "lucide-react";
import { useCart, type CartSaleUnit } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { useQuickAdd } from "@/components/pro/quick-add-context";
import { QuickAddRow } from "@/components/pro/quick-add-row";
import { searchCatalogProducts } from "@/lib/catalog-search";
import { formatPriceEUR } from "@/lib/catalog-pricing";
import { QUICK_ADD_RESULT_LIMIT, resolveUsualProducts } from "@/lib/quick-add";
import { tokenizeSearchQuery } from "@/lib/text-search";
import { COLORS } from "@/lib/ui";

/**
 * Full-screen search for adding products in a few taps: results show while
 * typing (the catalogue is already in the browser), each + adds at once, and
 * the bar at the bottom leads to the cart.
 */
export function QuickAddSheet() {
  const quickAdd = useQuickAdd();
  const { t } = useLanguage();
  const { itemCount, total } = useCart();
  const [query, setQuery] = useState("");
  const [saleUnit, setSaleUnit] = useState<CartSaleUnit>("PACK");
  const deferredQuery = useDeferredValue(query);

  const indexState = quickAdd?.indexState;
  const index = indexState?.status === "ready" ? indexState.index : null;
  const hasQuery = tokenizeSearchQuery(deferredQuery).length > 0;

  const results = useMemo(() => {
    if (!index || !hasQuery) return [];
    return searchCatalogProducts(index.products, deferredQuery).slice(0, QUICK_ADD_RESULT_LIMIT);
  }, [index, hasQuery, deferredQuery]);
  const usual = useMemo(() => (index ? resolveUsualProducts(index).slice(0, 12) : []), [index]);

  if (!quickAdd) return null;
  const { isOpen, close, leaveTo, inputRef, loadIndex } = quickAdd;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  };

  const loading = !index && (indexState?.status === "loading" || indexState?.status === "idle");
  const failed = !index && indexState?.status === "error";
  const searching = query !== deferredQuery;

  let heading: string | null = null;
  if (index && hasQuery) {
    heading =
      results.length === 0
        ? null
        : t(results.length === 1 ? "{count} résultat" : "{count} résultats", { count: results.length });
  } else if (index && usual.length > 0) {
    heading = t("Vos produits habituels");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Ajout rapide")}
      onKeyDown={onKeyDown}
      hidden={!isOpen}
      className="fixed inset-0 z-[70] flex justify-center lg:items-start lg:bg-black/40 lg:p-10"
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden lg:h-auto lg:max-h-[85vh] lg:max-w-[560px] lg:rounded-xl lg:shadow-2xl" style={{ background: COLORS.bg }}>
        <div
          className="shrink-0 px-3 pb-3 pt-[max(0.625rem,env(safe-area-inset-top))]"
          style={{ background: "linear-gradient(180deg, #1E2A0E 0%, #2B3B14 100%)" }}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={close}
              aria-label={t("Fermer l'ajout rapide")}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white hover:bg-white/10"
            >
              <ChevronLeft className="h-6 w-6 rtl:rotate-180" strokeWidth={2.2} />
            </button>
            <div className="relative flex h-12 min-w-0 flex-1 items-center rounded-xl bg-white ps-3 pe-1.5">
              {searching || loading ? (
                <Loader2 aria-hidden className="h-[18px] w-[18px] shrink-0 animate-spin motion-reduce:animate-none" style={{ color: COLORS.primary }} strokeWidth={2.4} />
              ) : (
                <Search aria-hidden className="h-[18px] w-[18px] shrink-0" style={{ color: COLORS.primary }} strokeWidth={2.4} />
              )}
              <input
                ref={inputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label={t("Chercher un produit ou un SKU")}
                placeholder={t("Produit, marque ou SKU")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-full w-0 min-w-0 flex-1 bg-transparent px-2 text-[16px] outline-none [&::-webkit-search-cancel-button]:appearance-none"
                style={{ color: COLORS.text }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label={t("Effacer la recherche")}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                  style={{ background: COLORS.beige, color: COLORS.muted }}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.6} />
                </button>
              )}
            </div>
          </div>
          <div
            role="group"
            aria-label={t("Ajouter par")}
            className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg p-[3px]"
            style={{ background: "rgba(255,255,255,0.12)" }}
          >
            {(["PACK", "UNIT"] as const).map((unit) => {
              const active = saleUnit === unit;
              return (
                <button
                  key={unit}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSaleUnit(unit)}
                  className="h-9 rounded-md text-[13px] font-semibold transition-colors"
                  style={{
                    background: active ? "#FFFFFF" : "transparent",
                    color: active ? "#2B3B14" : "#FFFFFF",
                  }}
                >
                  {unit === "PACK" ? t("Par carton") : t("À l'unité")}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-28 pt-3 lg:pb-24">
          {heading && (
            <p className="mb-2 px-1 text-[12px] font-medium" style={{ color: COLORS.muted }}>
              {heading}
            </p>
          )}

          {loading && (
            <div className="overflow-hidden rounded-xl border bg-white" style={{ borderColor: COLORS.border }} aria-busy="true">
              <span className="sr-only">{t("Chargement du catalogue…")}</span>
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 border-t px-3 py-2.5 first:border-t-0" style={{ borderColor: COLORS.beige }}>
                  <div className="h-[52px] w-[52px] animate-pulse rounded-md" style={{ background: COLORS.beige }} />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-3/4 animate-pulse rounded" style={{ background: COLORS.beige }} />
                    <div className="h-3 w-1/3 animate-pulse rounded" style={{ background: COLORS.beige }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {failed && (
            <div className="rounded-xl border bg-white p-6 text-center text-[13px]" style={{ borderColor: COLORS.border, color: COLORS.text }}>
              <p>{t("Le catalogue n'a pas pu être chargé.")}</p>
              <button
                type="button"
                onClick={loadIndex}
                className="mt-3 rounded-md px-4 py-2 text-[13px] font-semibold text-white"
                style={{ background: COLORS.primary }}
              >
                {t("Réessayer")}
              </button>
            </div>
          )}

          {index && hasQuery && results.length === 0 && (
            <div className="rounded-xl border bg-white p-6 text-center text-[13px]" style={{ borderColor: COLORS.border, color: COLORS.muted }}>
              {t("Aucun produit ne correspond à « {query} ».", { query: deferredQuery.trim() })}
              <br />
              {t("Vérifiez l'orthographe ou essayez un nom de marque, une catégorie ou un SKU.")}
            </div>
          )}

          {index && !hasQuery && usual.length === 0 && (
            <p className="px-1 pt-6 text-center text-[13px]" style={{ color: COLORS.muted }}>
              {t("Tapez le nom d'un produit, une marque ou un SKU.")}
            </p>
          )}

          {index && (hasQuery ? results.length > 0 : usual.length > 0) && (
            <div className="divide-y overflow-hidden rounded-xl border bg-white" style={{ borderColor: COLORS.border }}>
              {hasQuery
                ? results.map((product) => (
                    <QuickAddRow key={product.id} product={product} saleUnit={saleUnit} showSku />
                  ))
                : usual.map(({ usual: u, product }) => (
                    <QuickAddRow key={`${product.id}:${u.saleUnit}`} product={product} saleUnit={saleUnit} />
                  ))}
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:pb-3">
          {itemCount > 0 ? (
            <a
              href="/pro/cart"
              onClick={(event) => {
                event.preventDefault();
                leaveTo("/pro/cart");
              }}
              className="pointer-events-auto flex h-14 w-full max-w-[560px] items-center gap-3 rounded-2xl px-4 text-white shadow-[0_8px_24px_rgba(30,42,14,0.35)]"
              style={{ background: COLORS.primary }}
            >
              <span
                key={itemCount}
                className="cart-count-bump grid h-7 min-w-7 place-items-center rounded-full bg-white px-1.5 text-[13px] font-extrabold tabular-nums"
                style={{ color: COLORS.primary }}
              >
                {itemCount}
              </span>
              <ShoppingCart className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden />
              <span className="flex-1 text-[14px] font-semibold">{t("Voir le panier")}</span>
              <span className="ltr-isolate text-[15px] font-extrabold">
                {formatPriceEUR(total)} <span className="text-[11px] font-semibold opacity-80">{t("HT")}</span>
              </span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
