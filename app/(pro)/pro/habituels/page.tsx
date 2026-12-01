import { COLORS, DISPLAY_FONT } from "@/lib/ui";
import { getTranslator } from "@/lib/server-language";
import { UsualProductsList } from "./usual-products-list";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getTranslator();
  return { title: t("Mes produits habituels") };
}

export default async function ProUsualProductsPage() {
  const { t } = await getTranslator();
  return (
    <main className="mx-auto w-full max-w-[1180px] px-4 py-5 pb-16 sm:px-6 sm:py-8">
      <h1
        className="text-[22px] font-extrabold tracking-tight sm:text-[28px]"
        style={{ color: COLORS.text, fontFamily: DISPLAY_FONT }}
      >
        {t("Mes produits habituels")}
      </h1>
      <p className="mt-1 text-[13px] leading-relaxed" style={{ color: COLORS.muted }}>
        {t("Les produits que vous commandez souvent, avec la quantité de votre dernière commande.")}
      </p>
      <UsualProductsList />
    </main>
  );
}
