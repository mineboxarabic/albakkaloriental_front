"use client";

import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useQuickAdd } from "@/components/pro/quick-add-context";
import { COLORS } from "@/lib/ui";

const SEARCH_BAR_PAGES = ["/pro/products", "/pro/categories", "/pro/marques", "/pro/habituels"];

/** Pages that keep the quick-add search bar under the header on phones. */
export function showsMobileSearchBar(pathname: string | null): boolean {
  if (!pathname) return false;
  return SEARCH_BAR_PAGES.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/**
 * The phone search bar, pinned under the header on catalogue pages. It opens
 * quick add rather than searching in place, so results never land below the
 * fold behind the keyboard.
 */
export function ProMobileSearchBar() {
  const pathname = usePathname();
  const quickAdd = useQuickAdd();
  const { t } = useLanguage();
  if (!quickAdd?.enabled || !showsMobileSearchBar(pathname)) return null;

  return (
    <div className="border-b px-4 py-2.5 lg:hidden" style={{ background: COLORS.bg, borderColor: "#ECE7DA" }}>
      <button
        type="button"
        onClick={quickAdd.open}
        className="flex h-12 w-full items-center gap-2.5 rounded-xl border-[1.5px] bg-white px-3.5 text-start shadow-[0_2px_8px_rgba(30,42,14,0.08)]"
        style={{ borderColor: COLORS.primary }}
      >
        <Search className="h-5 w-5 shrink-0" style={{ color: COLORS.primary }} strokeWidth={2.2} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[14.5px]" style={{ color: COLORS.muted }}>
          {t("Chercher un produit ou un SKU")}
        </span>
        <span
          className="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold"
          style={{ background: "#EEF2E6", color: COLORS.primary }}
        >
          {t("Ajout rapide")}
        </span>
      </button>
    </div>
  );
}
