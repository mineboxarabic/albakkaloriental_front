import { TranslatedText } from "@/components/translated-text";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import type { ProductCard as ProductCardData } from "@/lib/catalog";
import { COLORS, productImage } from "@/lib/ui";
import { ProductAdminActions } from "@/components/admin/product-admin-actions";
import { ProProductCardActions } from "@/components/pro/pro-product-card-actions";

export function ProProductCard({
  product,
  authenticated = true,
}: {
  product: ProductCardData;
  authenticated?: boolean;
}) {
  const isOutOfStock = product.isOutOfStock;

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-sm border bg-white transition hover:shadow-md"
      style={{ borderColor: COLORS.border, opacity: isOutOfStock ? 0.85 : 1 }}
    >
      <ProductAdminActions productId={product.id} />
      {isOutOfStock && (
        <span
          className="absolute start-2 top-2 z-10 inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[10px] font-bold tracking-[0.1em] text-white"
          style={{ background: COLORS.red }}
        >
          <AlertCircle className="h-3 w-3" strokeWidth={2.4} />
          <TranslatedText value={"RUPTURE"} />{" "}
        </span>
      )}
      <Link
        href={`/pro/products/${product.id}`}
        prefetch={false}
        className="block h-[140px] w-full"
        style={{ background: COLORS.beige }}
      >
        <Image
          src={productImage(product.imageUrl)}
          alt={product.name}
          width={240}
          height={240}
          className="h-full w-full object-cover"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-3">
        <Link
          href={`/pro/products/${product.id}`}
          prefetch={false}
          className="line-clamp-2 min-h-[34px] text-[12.5px] font-semibold leading-tight"
          style={{ color: COLORS.text }}
        >
          {product.name}
        </Link>

        {/* Pinned to the bottom so prices and buttons line up across a row. */}
        <div className="mt-auto pt-1">
          {authenticated ? (
            <ProProductCardActions
              productId={product.id}
              name={product.name}
              imageUrl={product.imageUrl}
              unitsPerPack={product.unitsPerPack}
              baseUnit={product.baseUnit}
              piecePrice={product.effectivePrice}
              isOutOfStock={isOutOfStock}
              availableStock={product.availableStock}
            />
          ) : (
            <Link
              href="/pro/login"
              className="grid h-10 place-items-center rounded-sm border text-[12px] font-semibold"
              style={{ borderColor: COLORS.primary, color: COLORS.primary }}
            >
              <TranslatedText value={"Connectez-vous pour voir le prix"} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
