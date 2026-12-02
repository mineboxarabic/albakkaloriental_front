// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductPrice } from "@/components/pro/product-price";
import { AddStepper } from "@/components/pro/add-stepper";

describe("ProductPrice", () => {
  it("leads with the piece price and writes the carton as a multiplication", () => {
    render(<ProductPrice piecePrice={1.3} unitsPerPack={24} />);
    expect(screen.getByText("1,30 €")).toBeInTheDocument();
    expect(screen.getByText("24 × 1,30 = 31,20 €")).toBeInTheDocument();
  });

  it("can lead with the carton total", () => {
    render(<ProductPrice piecePrice={1.3} unitsPerPack={24} lead="pack" />);
    expect(screen.getByText("31,20 €")).toBeInTheDocument();
    expect(screen.getByText("24 × 1,30")).toBeInTheDocument();
  });

  it("shows only the piece price for a loose unit or a one-piece pack", () => {
    const { rerender } = render(<ProductPrice piecePrice={1.3} unitsPerPack={24} saleUnit="UNIT" />);
    expect(screen.queryByText(/×/)).not.toBeInTheDocument();
    rerender(<ProductPrice piecePrice={4} unitsPerPack={1} />);
    expect(screen.queryByText(/×/)).not.toBeInTheDocument();
    expect(screen.getByText("4,00 €")).toBeInTheDocument();
  });

  it("shows the fallback instead of a 0,00 € price", () => {
    render(<ProductPrice piecePrice={0} unitsPerPack={24} fallback="Prix sur demande" />);
    expect(screen.getByText("Prix sur demande")).toBeInTheDocument();
    expect(screen.queryByText(/0,00/)).not.toBeInTheDocument();
  });
});

describe("AddStepper", () => {
  const labels = {
    addLabel: "Ajouter",
    removeLabel: "Retirer un",
    removeLastLabel: "Retirer du devis",
    groupLabel: "Produit",
  };

  it("is a plain + until something is added", () => {
    const onAdd = vi.fn();
    render(<AddStepper qty={0} onAdd={onAdd} onRemove={vi.fn()} canAdd {...labels} />);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("shows − qty + once added, with a remove at one", () => {
    const onRemove = vi.fn();
    const { rerender } = render(<AddStepper qty={1} onAdd={vi.fn()} onRemove={onRemove} canAdd {...labels} />);
    fireEvent.click(screen.getByRole("button", { name: "Retirer du devis" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    rerender(<AddStepper qty={3} onAdd={vi.fn()} onRemove={onRemove} canAdd {...labels} />);
    expect(screen.getByRole("group", { name: "Produit" })).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: "Retirer un" })).toBeInTheDocument();
  });

  it("disables + at the stock limit", () => {
    render(<AddStepper qty={2} onAdd={vi.fn()} onRemove={vi.fn()} canAdd={false} {...labels} />);
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeDisabled();
  });
});
