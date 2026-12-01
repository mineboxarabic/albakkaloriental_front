import { test, expect } from "@playwright/test";
import { MockBackend } from "./mock-backend";

let backend: MockBackend;

test.beforeAll(async () => {
  backend = new MockBackend(3091);
  await backend.start();
});

test.afterAll(async () => {
  await backend.stop();
});

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.describe("Pro portal on a phone", () => {
  test("adds products through quick add and usual products", async ({ page }) => {
    await page.goto("/pro/login");
    await page.locator('input[name="identifier"]').fill("pro@example.com");
    await page.locator('input[name="password"]').fill("password123");
    await page.getByRole("button", { name: "Accéder au portail" }).click();
    await expect(page).toHaveURL(/\/pro\/(account|products)/, { timeout: 15000 });

    await page.goto("/pro/products");
    const tabBar = page.getByRole("navigation", { name: "Navigation principale" });
    await expect(tabBar).toBeVisible();

    // Usual products sit at the top of the catalogue.
    const usual = page.getByRole("region", { name: "Mes produits habituels" });
    await expect(usual.getByText("Produit Pro 2")).toBeVisible();

    // Quick add: search, add, back closes it without leaving the page.
    await page.getByRole("button", { name: /Chercher un produit ou un SKU/ }).click();
    const dialog = page.getByRole("dialog", { name: "Ajout rapide" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("searchbox")).toBeFocused();
    await dialog.getByRole("searchbox").fill("pp-2");
    await expect(dialog.getByText("1 résultat")).toBeVisible();
    await dialog.getByRole("button", { name: "Ajouter un carton au devis" }).click();
    await expect(dialog.getByRole("link", { name: /Voir le panier/ })).toContainText("144,00");

    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/pro\/products$/);
    await expect(tabBar.getByRole("link", { name: /Panier/ })).toContainText("1");

    // Usual products page: last quantity added in one tap.
    await tabBar.getByRole("link", { name: /Habituels/ }).click();
    await expect(page.getByRole("heading", { name: "Mes produits habituels" })).toBeVisible();
    await expect(page.getByText("Dernière fois : 1 carton")).toBeVisible();
  });
});
