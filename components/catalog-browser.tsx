import {
  getProducts,
  getCategoryItems,
  getMarques,
  type CatalogAudience,
} from "@/lib/catalog";
import { getLanguage } from "@/lib/server-language";
import {
  buildCategoryNavigation,
  matchesCategory,
} from "@/lib/catalog-navigation";
import { searchCatalogProducts } from "@/lib/catalog-search";
import { sortProducts, parseSortKey } from "@/lib/catalog-sort";
import { translate } from "@/lib/translations";
import { getProMe } from "@/actions/pro-me";
import { getCatalogAdmin } from "@/lib/catalog-admin";
import { AdminCatalogBrowser } from "@/components/admin/admin-catalog-browser";
import { ProductCard } from "@/components/retail/product-card";
import { ProProductCard } from "@/components/pro/pro-product-card";
import { UsualProductsSection } from "@/components/pro/usual-products-section";
import { CatalogSearchInput } from "@/components/catalog-search-input";
import { CatalogSortSelect } from "@/components/catalog-sort-select";
import { SubcategoryChip } from "@/components/browse-cards";
import { CatalogPagination } from "@/components/catalog-pagination";
import {
  CatalogLink,
  CatalogResults,
  CatalogTransitionProvider,
} from "@/components/catalog-transition";
import {
  paginateCatalog,
  type CatalogSearchParams,
} from "@/lib/catalog-pagination";
export type { CatalogSearchParams } from "@/lib/catalog-pagination";
export async function CatalogBrowser({
  audience,
  searchParams,
}: {
  audience: CatalogAudience;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const language = await getLanguage();
  const params = await searchParams;
  if (params.adminView === "all" && await getCatalogAdmin(audience)) {
    return <AdminCatalogBrowser params={params} audience={audience} base={audience === "pro" ? "/pro/products" : "/products"} />;
  }
  const [{ products, backendDown }, categoryItems, marques, me] =
    await Promise.all([
      getProducts({ audience, language }),
      getCategoryItems(),
      getMarques(),
      audience === "pro" ? getProMe() : Promise.resolve(null),
    ]);
  const navigation = buildCategoryNavigation(categoryItems, products, language);
  const category = [
    ...navigation,
    ...navigation.flatMap((c) => c.children),
  ].find((c) => c.value === params.category || c.name === params.category);
  // Subcategory shortcuts: the children of the selected category, or its
  // siblings when a subcategory is selected.
  const parentOfSelected = category
    ? (navigation.find((parent) => parent.id === category.id) ??
      navigation.find((parent) =>
        parent.children.some((child) => child.id === category.id),
      ))
    : undefined;
  const subcategoryShortcuts = parentOfSelected?.children ?? [];
  const filtered = products.filter(
    (p) =>
      (!params.category || matchesCategory(p, params.category)) &&
      (!params.marque || p.marques.includes(params.marque)) &&
      (!params.tag || p.tags?.includes(params.tag)),
  );
  // Relevance order survives the default sort, which only lifts in-stock items first.
  const searched = searchCatalogProducts(filtered, params.q ?? "");
  const sorted = sortProducts(searched, parseSortKey(params.sort), language);
  const pagination = paginateCatalog(sorted, params.page);
  const base = audience === "pro" ? "/pro/products" : "/products";
  const t = (text: string) => translate(text, language);
  const href = (query: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) search.set(key, value);
    }
    return search.size ? `${base}?${search}` : base;
  };
  const link = (value?: string) =>
    href({ category: value, q: params.q, sort: params.sort });
  const clearSearchHref = href({
    category: params.category,
    marque: params.marque,
    tag: params.tag,
    sort: params.sort,
  });
  const isPro = audience === "pro";
  // Signed-in pros search through quick add on phones (bar under the header).
  const quickAdd = isPro && Boolean(me?.ok);
  const showUsual =
    quickAdd &&
    !params.q &&
    !params.category &&
    !params.marque &&
    !params.tag &&
    pagination.page === 1;
  const parentIsActive = (parent: (typeof navigation)[number]) =>
    params.category === parent.value ||
    parent.children.some((child) => child.value === params.category);
  const productCount = `${sorted.length} ${t(sorted.length === 1 ? "produit" : "produits")}`;
  const activeLabel =
    category?.label ||
    params.category ||
    params.marque ||
    t(audience === "pro" ? "Catalogue professionnel" : "Tous les produits");
  return (
    <CatalogTransitionProvider>
    <main
      className={`mx-auto w-full max-w-[1180px] pb-16 ${isPro ? "px-4 py-4 sm:px-5 lg:py-8" : "px-5 py-8"}`}
    >
      <header
        className={`flex flex-wrap items-end justify-between ${isPro ? "mb-4 gap-3 lg:mb-6 lg:gap-4" : "mb-6 gap-4"}`}
      >
        <div className="min-w-0">
          <h1 className={`font-bold text-[#171717] ${quickAdd ? "text-[22px] leading-tight lg:text-3xl" : "text-3xl"}`}>
            {activeLabel}
          </h1>
          <p className={`text-sm text-[#6B665D] ${quickAdd ? "mt-2 hidden lg:block" : "mt-2"}`}>
            {productCount}
          </p>
        </div>
        <div
          className={`flex items-center gap-2 ${quickAdd ? "w-full justify-between lg:w-auto lg:justify-start" : "w-full sm:w-auto"}`}
        >
          {/* On phones the count shares the sort row, so products start higher. */}
          {quickAdd && <p className="text-sm text-[#6B665D] lg:hidden">{productCount}</p>}
          <CatalogSearchInput
            className={quickAdd ? "hidden min-w-0 lg:block lg:w-64" : "min-w-0 flex-1 sm:w-64"}
          />
          <CatalogSortSelect />
        </div>
      </header>
      {quickAdd && params.q && (
        <CatalogLink
          href={clearSearchHref}
          className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-[#3F561F] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#3F561F] lg:hidden"
        >
          <span className="truncate">« {params.q} »</span>
          <span aria-hidden>×</span>
          <span className="sr-only">{t("Effacer la recherche")}</span>
        </CatalogLink>
      )}
      {isPro && navigation.length > 0 && (
        <nav
          aria-label={t("Catégories")}
          className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:-mx-5 sm:px-5 lg:hidden"
        >
          {[
            {
              key: "all",
              href: link(),
              label: t("Tout"),
              active: !params.category && !params.marque && !params.tag,
            },
            ...navigation.map((parent) => ({
              key: parent.id,
              href: link(parent.value),
              label: parent.label,
              active: parentIsActive(parent),
            })),
          ].map((chip) => (
            <CatalogLink
              key={chip.key}
              href={chip.href}
              aria-current={chip.active ? "page" : undefined}
              className="flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px]"
              // Inline, so the global [aria-current] link colour cannot win.
              style={
                chip.active
                  ? { background: "#3F561F", borderColor: "#3F561F", color: "#FFFFFF", fontWeight: 600 }
                  : { background: "#FFFFFF", borderColor: "#DDD8CC", color: "#171717", fontWeight: 500 }
              }
            >
              {chip.label}
            </CatalogLink>
          ))}
        </nav>
      )}
      {backendDown && (
        <p role="status" className="mb-5 rounded-lg bg-amber-50 p-4">
          {t("Le catalogue est temporairement indisponible.")}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[210px_1fr]">
        <aside
          aria-label={t("Catégories")}
          className={isPro ? "hidden min-w-0 lg:block" : "min-w-0"}
        >
          <CatalogLink
            href={link()}
            className="mb-3 inline-block text-sm font-semibold text-[#3F561F]"
          >
            {t("Tous les produits")}
          </CatalogLink>
          <div className="flex gap-3 overflow-x-auto pb-3 lg:block">
            {navigation.map((parent) => (
              <details
                key={parent.id}
                open
                className="min-w-[170px] rounded-lg border border-[#DDD8CC] bg-white p-3 lg:mb-3"
              >
                <summary className="cursor-pointer text-sm font-semibold text-[#3F561F]">
                  <CatalogLink
                    href={link(parent.value)}
                    aria-current={
                      params.category === parent.value ? "page" : undefined
                    }
                  >
                    {parent.label}
                  </CatalogLink>
                </summary>
                <ul className="mt-2 space-y-2 text-xs text-[#6B665D]">
                  {parent.children.map((child) => (
                    <li key={child.id}>
                      <CatalogLink
                        href={link(child.value)}
                        aria-current={
                          params.category === child.value ? "page" : undefined
                        }
                        className="hover:underline"
                      >
                        {child.label}
                      </CatalogLink>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          {marques.length > 0 && (
            <details className="mt-4">
              <summary className="text-sm font-semibold">
                {t("Marques")}
              </summary>
              <ul className="mt-3 space-y-2 text-xs">
                {marques.map((m) => (
                  <li key={m.id}>
                    <CatalogLink href={href({ marque: m.name })}>
                      {m.name}
                    </CatalogLink>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </aside>
        <CatalogResults className="min-w-0">
        <section aria-label={t("Produits")} className="min-w-0">
          {showUsual && <UsualProductsSection />}
          {subcategoryShortcuts.length > 0 && (
            <nav
              aria-label={t("Sous-catégories")}
              className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none"
            >
              {subcategoryShortcuts.map((child) => (
                <div key={child.id} className="w-[180px] shrink-0">
                  <SubcategoryChip
                    name={child.label}
                    image={child.image}
                    imageFit={child.imageFit}
                    href={`${base}?${new URLSearchParams({
                      category: child.value,
                      ...(params.sort ? { sort: params.sort } : {}),
                    }).toString()}`}
                    active={child.id === category?.id}
                  />
                </div>
              ))}
            </nav>
          )}
          <CatalogPagination
            base={base}
            params={params}
            page={pagination.page}
            totalPages={pagination.totalPages}
            language={language}
          />
          {sorted.length === 0 ? (
            <div className="rounded-lg border border-[#DDD8CC] bg-white p-8 text-center text-sm">
              <p className="text-[#171717]">
                {params.q
                  ? translate("Aucun produit ne correspond à « {query} ».", language, { query: params.q })
                  : t("Aucun produit trouvé.")}
              </p>
              {params.q && (
                <p className="mt-2 text-[#6B665D]">
                  {t("Vérifiez l'orthographe ou essayez un nom de marque, une catégorie ou un SKU.")}
                </p>
              )}
              {(params.q || params.category || params.marque || params.tag) && (
                <CatalogLink
                  href={params.q ? clearSearchHref : base}
                  className="mt-4 inline-flex rounded-sm bg-[#3F561F] px-4 py-2 text-[12.5px] font-semibold text-white"
                >
                  {params.q ? t("Effacer la recherche") : t("Tous les produits")}
                </CatalogLink>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {pagination.items.map((product) =>
                audience === "pro" ? (
                  <ProProductCard
                    key={product.id}
                    product={product}
                    authenticated={Boolean(me?.ok)}
                    language={language}
                  />
                ) : (
                  <ProductCard
                    key={product.id}
                    product={product}
                    language={language}
                  />
                ),
              )}
            </div>
          )}
          <CatalogPagination
            base={base}
            params={params}
            page={pagination.page}
            totalPages={pagination.totalPages}
            language={language}
          />
        </section>
        </CatalogResults>
      </div>
    </main>
    </CatalogTransitionProvider>
  );
}
