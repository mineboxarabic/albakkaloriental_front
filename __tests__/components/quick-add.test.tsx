// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { QuickAddIndex, QuickAddProduct } from "@/lib/quick-add";

const cartMock = vi.hoisted(() => ({
  items: [] as Array<{ lineId: string; key: string; productId: string; saleUnit: "PACK" | "UNIT"; quantity: number }>,
  addItem: vi.fn().mockResolvedValue({ ok: true }),
  updateQty: vi.fn().mockResolvedValue({ ok: true }),
  itemCount: 0,
  total: 0,
}));
const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("@/components/cart-context", () => ({ useCart: () => cartMock }));
vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/pro/products",
}));

import { QuickAddProvider, resetQuickAddCache } from "@/components/pro/quick-add-provider";
import { useQuickAdd } from "@/components/pro/quick-add-context";
import { UsualProductsList } from "@/app/(pro)/pro/habituels/usual-products-list";

function product(id: string, name: string, overrides: Partial<QuickAddProduct> = {}): QuickAddProduct {
  return {
    id,
    name,
    sku: id.toUpperCase(),
    supplierReferences: [],
    marques: ["BARBICAN"],
    tags: [],
    category: "Boissons",
    categoryLabel: "Boissons",
    imageUrl: null,
    unitsPerPack: 24,
    baseUnit: "PIECE",
    effectivePrice: 1.3,
    isOutOfStock: false,
    availableStock: 240,
    ...overrides,
  };
}

const INDEX: QuickAddIndex = {
  products: [
    product("grenade", "Barbican Grenade 330ml"),
    product("pomme", "Barbican Pomme 330ml"),
    product("peche", "Barbican Pêche 330ml", { isOutOfStock: true, availableStock: 0 }),
    product("tomate", "Concentré de Tomates Durra 800g", {
      marques: ["DURRA"],
      category: "Condiments",
      categoryLabel: "Condiments",
      unitsPerPack: 12,
      effectivePrice: 1.9,
    }),
  ],
  usual: [
    { productId: "tomate", saleUnit: "PACK", lastQuantity: 3, orderCount: 4, lastOrderedAt: "2026-11-20T10:00:00Z" },
    { productId: "grenade", saleUnit: "PACK", lastQuantity: 2, orderCount: 2, lastOrderedAt: "2026-11-18T10:00:00Z" },
  ],
};

function OpenButton() {
  const quickAdd = useQuickAdd();
  return (
    <button type="button" onClick={quickAdd?.open}>
      ouvrir
    </button>
  );
}

function renderWithProvider(children: React.ReactNode) {
  return render(
    <QuickAddProvider enabled cacheKey="u1:c1">
      {children}
    </QuickAddProvider>,
  );
}

beforeEach(() => {
  resetQuickAddCache();
  cartMock.items = [];
  cartMock.itemCount = 0;
  cartMock.total = 0;
  cartMock.addItem.mockClear();
  cartMock.updateQty.mockClear();
  routerMock.replace.mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => INDEX }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("Quick add", () => {
  it("opens focused on the search field and shows the usual products before typing", async () => {
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    const dialog = screen.getByRole("dialog", { name: "Ajout rapide" });
    expect(within(dialog).getByRole("searchbox")).toHaveFocus();
    expect(await within(dialog).findByText("Vos produits habituels")).toBeInTheDocument();
    expect(within(dialog).getByText("Concentré de Tomates Durra 800g")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/pro/quick-add", expect.anything());
  });

  it("finds products as you type and adds a carton at the client's price", async () => {
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByText("Vos produits habituels");
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "barbican" } });
    expect(await within(dialog).findByText("3 résultats")).toBeInTheDocument();
    expect(within(dialog).getByText("RUPTURE")).toBeInTheDocument();
    expect(within(dialog).getAllByText("31,20 €")).toHaveLength(3);

    // Same match on every name: the shortest name ranks first.
    fireEvent.click(within(dialog).getAllByRole("button", { name: "Ajouter un carton au devis" })[0]);
    await waitFor(() =>
      expect(cartMock.addItem).toHaveBeenCalledWith(
        expect.objectContaining({ productId: "pomme", saleUnit: "PACK", unitPrice: expect.closeTo(31.2) }),
        1,
      ),
    );
  });

  it("adds single units once 'À l'unité' is chosen", async () => {
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByText("Vos produits habituels");
    fireEvent.click(within(dialog).getByRole("button", { name: "À l'unité" }));
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "pomme" } });
    fireEvent.click(await within(dialog).findByRole("button", { name: "Ajouter une unité au devis" }));
    await waitFor(() =>
      expect(cartMock.addItem).toHaveBeenCalledWith(
        expect.objectContaining({ productId: "pomme", saleUnit: "UNIT", unitPrice: 1.3 }),
        1,
      ),
    );
  });

  it("says so when nothing matches", async () => {
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByText("Vos produits habituels");
    fireEvent.change(within(dialog).getByRole("searchbox"), { target: { value: "harissa" } });
    expect(await within(dialog).findByText(/Aucun produit ne correspond à « harissa »/)).toBeInTheDocument();
  });

  it("closes with the phone's back button", async () => {
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    act(() => {
      window.history.replaceState(null, "");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("leads to the cart without leaving an extra history entry", async () => {
    cartMock.itemCount = 2;
    cartMock.total = 62.4;
    renderWithProvider(<OpenButton />);
    fireEvent.click(screen.getByRole("button", { name: "ouvrir" }));
    fireEvent.click(screen.getByRole("link", { name: /Voir le panier/ }));
    expect(routerMock.replace).toHaveBeenCalledWith("/pro/cart");
  });
});

describe("Mes produits habituels", () => {
  it("adds the quantity of the last order in one tap", async () => {
    renderWithProvider(<UsualProductsList />);
    fireEvent.click(await screen.findByRole("button", { name: "Ajouter 3 cartons au panier" }));
    await waitFor(() =>
      expect(cartMock.addItem).toHaveBeenCalledWith(
        expect.objectContaining({ productId: "tomate", saleUnit: "PACK", unitPrice: expect.closeTo(22.8) }),
        3,
      ),
    );
  });

  it("refills everything like last time, raising lines that are short", async () => {
    cartMock.items = [{ lineId: "l1", key: "l1", productId: "grenade", saleUnit: "PACK", quantity: 1 }];
    renderWithProvider(<UsualProductsList />);
    fireEvent.click(await screen.findByRole("button", { name: /Tout ajouter comme la dernière fois/ }));
    await waitFor(() => expect(cartMock.updateQty).toHaveBeenCalledWith("l1", 2));
    expect(cartMock.addItem).toHaveBeenCalledWith(expect.objectContaining({ productId: "tomate" }), 3);
  });

  it("filters by section", async () => {
    renderWithProvider(
      <div data-testid="usual-list">
        <UsualProductsList />
      </div>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Boissons" }));
    const list = screen.getByTestId("usual-list");
    expect(within(list).queryByText("Concentré de Tomates Durra 800g")).not.toBeInTheDocument();
    expect(within(list).getByText("Barbican Grenade 330ml")).toBeInTheDocument();
  });
});
