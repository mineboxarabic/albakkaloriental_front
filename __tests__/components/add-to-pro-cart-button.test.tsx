// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AddToProCartButton } from "@/app/(pro)/pro/products/[id]/add-to-pro-cart-button";

const cartMock = vi.hoisted(() => ({
  items: [] as Array<{ productId: string; saleUnit: "PACK" | "UNIT"; quantity: number }>,
  addItem: vi.fn(),
  updateQty: vi.fn(),
}));
vi.mock("@/components/cart-context", () => ({ useCart: () => cartMock }));

const props = {
  productId: "p1",
  name: "Amba en poudre",
  imageUrl: null,
  unitsPerPack: 12,
  pricing: { effectivePrice: 0.5, unitsPerPack: 12, unitSellingPrice: null },
  availableStock: null,
};

beforeEach(() => {
  cartMock.items = [];
  cartMock.addItem.mockReset();
});

describe("AddToProCartButton", () => {
  it("shows a carton block and a unit block, each adding its own sale unit at once", () => {
    cartMock.addItem.mockResolvedValue({ ok: true });
    render(<AddToProCartButton {...props} />);

    expect(screen.getByText("12 × 0,50")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /ajouter un carton au devis/i }));
    expect(cartMock.addItem).toHaveBeenLastCalledWith(
      expect.objectContaining({ saleUnit: "PACK", unitPrice: 6 }),
      1,
    );
    fireEvent.click(screen.getByRole("button", { name: /ajouter une unité au devis/i }));
    expect(cartMock.addItem).toHaveBeenLastCalledWith(
      expect.objectContaining({ saleUnit: "UNIT", unitPrice: 0.5 }),
      1,
    );
  });

  it("offers only the carton for a single-piece product", () => {
    render(
      <AddToProCartButton
        {...props}
        unitsPerPack={1}
        pricing={{ effectivePrice: 3, unitsPerPack: 1, unitSellingPrice: null }}
      />,
    );
    expect(screen.getByRole("button", { name: /ajouter un carton au devis/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ajouter une unité au devis/i })).not.toBeInTheDocument();
  });

  it("does not offer to order a product that has no price yet", () => {
    render(<AddToProCartButton {...props} pricing={{ ...props.pricing, effectivePrice: 0 }} />);

    expect(screen.queryByRole("button", { name: /ajouter un carton au devis/i })).not.toBeInTheDocument();
    expect(screen.getByText(/prix sur demande/i)).toBeInTheDocument();
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument();
  });

  it("turns a block into a stepper when its sale unit is in the cart", () => {
    cartMock.items = [{ lineId: "l1", productId: "p1", saleUnit: "PACK", quantity: 2 } as never];
    render(<AddToProCartButton {...props} />);

    expect(screen.getByRole("group", { name: "Amba en poudre" })).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: /ajouter une unité au devis/i })).toBeInTheDocument();
  });
});
