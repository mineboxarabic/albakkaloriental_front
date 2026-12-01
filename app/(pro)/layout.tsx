import type { ReactNode } from "react";
import { CartProvider } from "@/components/cart-context";
import { ProSiteHeader } from "@/components/pro/site-header";
import { getProMe } from "@/actions/pro-me";
import { COLORS } from "@/lib/ui";
import { getLanguage } from "@/lib/server-language";
import { getLocalizedProductNames } from "@/lib/catalog-navigation-server";
import { getCatalogAdmin } from "@/lib/catalog-admin";
import { CatalogAdminProvider } from "@/components/admin/catalog-admin-provider";
import { getProSession } from '@/lib/session';
import { CustomerAssistanceBanner } from '@/components/pro/customer-assistance-banner';
import { ProSessionGuard } from '@/components/pro/pro-session-guard';
import { QuickAddProvider } from '@/components/pro/quick-add-provider';
import { ProMobileSearchBar } from '@/components/pro/mobile-search-bar';
import { ProMobileTabBar } from '@/components/pro/mobile-tab-bar';

export default async function ProLayout({ children }: { children: ReactNode }) {
  const language = await getLanguage();
  const [meRes, productNames] = await Promise.all([
    getProMe(),
    getLocalizedProductNames("pro", language),
  ]);
  const authenticated = meRes.ok;
  const session = await getProSession();
  const assisting = authenticated && Boolean(session?.assistanceUserId);
  const admin = authenticated ? await getCatalogAdmin('pro') : null;
  const clientKey = meRes.ok ? `${meRes.user.id}:${meRes.customer.id}` : 'guest';

  return (
    <CatalogAdminProvider key={admin?.userId ?? 'guest'} audience="pro" available={Boolean(admin)} editBaseUrl={admin?.editBaseUrl}>
      <ProSessionGuard contextId={meRes.ok ? `${session?.userId}:${meRes.customer.id}` : 'guest'} />
      {/* Lifts fixed bottom notices above the phone tab bar. */}
      <div className={authenticated ? 'pro-tabbar-offset' : undefined}>
        <CartProvider
          key={clientKey}
          audience="pro"
          isAuthenticated={authenticated}
          productNames={productNames}
        >
          <QuickAddProvider key={clientKey} enabled={authenticated} cacheKey={clientKey}>
            <div className="flex min-h-screen flex-col" style={{ background: COLORS.bg }}>
              <div className="sticky top-0 z-40">
                <ProSiteHeader authenticated={authenticated} canActAsCustomer={meRes.ok && (meRes.user.role === 'ADMIN' || assisting)} />
                {assisting && meRes.ok && <CustomerAssistanceBanner companyName={meRes.customer.companyName} />}
                <ProMobileSearchBar />
              </div>
              <div className={authenticated ? 'flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0' : 'flex-1'}>{children}</div>
            </div>
            {authenticated && <ProMobileTabBar />}
          </QuickAddProvider>
        </CartProvider>
      </div>
    </CatalogAdminProvider>
  );
}
