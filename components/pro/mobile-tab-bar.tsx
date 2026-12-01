"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, History, Package, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart-context";
import { useLanguage } from "@/components/language-provider";
import { COLORS } from "@/lib/ui";

const TABS = [
  {
    label: "Catalogue",
    href: "/pro/products",
    icon: Package,
    match: ["/pro/products", "/pro/categories", "/pro/marques"],
  },
  { label: "Habituels", href: "/pro/habituels", icon: History, match: ["/pro/habituels"] },
  { label: "Commandes", href: "/pro/orders", icon: FileText, match: ["/pro/orders"] },
  { label: "Panier", href: "/pro/cart", icon: ShoppingCart, match: ["/pro/cart"] },
] as const;

/** Pages that are a step of their own and keep the whole screen. */
export function hidesProTabBar(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/pro/login") || pathname.startsWith("/pro/change-password");
}

/** The phone navigation: catalogue, usual products, orders and cart under the thumb. */
export function ProMobileTabBar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { itemCount } = useCart();
  if (hidesProTabBar(pathname)) return null;

  const isActive = (match: readonly string[]) =>
    match.some((base) => pathname === base || pathname?.startsWith(`${base}/`));

  return (
    <nav
      aria-label={t("Navigation principale")}
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] lg:hidden"
      style={{ borderColor: COLORS.border }}
    >
      <ul className="grid h-16 grid-cols-4">
        {TABS.map(({ label, href, icon: Icon, match }) => {
          const active = isActive(match);
          const isCart = href === "/pro/cart";
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] transition-colors"
                style={{ color: active ? COLORS.primary : COLORS.muted, fontWeight: active ? 700 : 500 }}
              >
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 2} aria-hidden />
                  {isCart && itemCount > 0 && (
                    <span
                      key={itemCount}
                      className="cart-count-bump absolute -end-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-none text-white tabular-nums"
                      style={{ background: COLORS.red }}
                    >
                      {itemCount}
                    </span>
                  )}
                </span>
                {t(label)}
                {isCart && itemCount > 0 && (
                  <span className="sr-only">{t("{count} articles", { count: itemCount })}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
