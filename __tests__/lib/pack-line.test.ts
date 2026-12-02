import { describe, expect, it } from "vitest";
import { formatPackLine } from "@/lib/catalog-pricing";

describe("formatPackLine", () => {
  it("shows how a carton is made up", () => {
    expect(formatPackLine(24, 1.3)).toBe("24 × 1,30 = 31,20 €");
    expect(formatPackLine(12, 4)).toBe("12 × 4,00 = 48,00 €");
  });

  it("shows nothing when there is nothing to multiply or no price", () => {
    expect(formatPackLine(1, 4)).toBeNull();
    expect(formatPackLine(24, 0)).toBeNull();
  });
});
