import { test, expect } from "@playwright/test";

/**
 * Smoke-Test der Shell (Browser-Modus, ohne Tauri/Engine).
 * Die Engine-Statusanzeige steht hier korrekt auf "nicht erreichbar".
 */
test("Shell laedt und navigiert zwischen Bereichen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: /Einstellungen/ }).click();
  await expect(page.getByRole("heading", { name: "Einstellungen" })).toBeVisible();

  await page.getByRole("link", { name: /Rechenweg/ }).click();
  await expect(page.getByRole("heading", { name: "Rechenweg" })).toBeVisible();
});
