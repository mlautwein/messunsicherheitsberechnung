import { test, expect } from "@playwright/test";

/**
 * E2E gegen die ECHTE Engine: die Einstellungen-Diagnose „Aktives Profil"
 * laedt die beschreibenden Profil-Metadaten ueber den additiven Endpunkt
 * profiles:describe. Belegt das Zusammenspiel UI ⇄ Engine ohne Mocking.
 */
test("Einstellungen zeigen das aktive Profil aus profiles:describe", async ({ page }) => {
  await page.goto("/einstellungen");
  await expect(page.getByRole("heading", { name: "Einstellungen" })).toBeVisible();

  // Diagnose-Karte ist vorhanden.
  await expect(page.getByRole("heading", { name: "Aktives Profil" })).toBeVisible();

  // Aus der Engine geladene Metadaten erscheinen (Version, Methodik, Modi).
  await expect(page.getByText("2025.1")).toBeVisible();
  await expect(page.getByText("Top-down")).toBeVisible();
  await expect(page.getByText(/Einzelwerte/)).toBeVisible();
});
