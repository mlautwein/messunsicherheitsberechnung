import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Budget-Verständlichkeit (docs/21, Teil B, E2E): Nach einer echten Berechnung
 * zeigt das Unsicherheitsbudget die Varianzanteil-Terminologie samt Erklärung,
 * dass Anteile keine Unsicherheiten sind. Keine UI-Berechnung.
 */
test("Budget zeigt Varianzanteil-Terminologie mit Erklärung", async ({ page }) => {
  await enableDemoData(page);
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  await page.getByTestId("first-run-cards").getByRole("button", { name: "Demo öffnen" }).click();

  await page.getByRole("link", { name: /Berechnung/ }).first().click();
  await expect(page).toHaveURL(/\/berechnung/);
  await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).click();

  // Budget erscheint mit neuer Terminologie.
  await expect(page.getByText("Unsicherheitsbudget").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Varianzanteil").first()).toBeVisible();

  // Ergebnisseite macht deutlich: Budgetanteile sind keine Unsicherheiten
  // (immer sichtbarer Hinweis, kein eingeklappter Block).
  await expect(page.getByText(/Budgetanteile sind keine Unsicherheiten/).first()).toBeVisible();

  // Erklärblock aufklappen und die 100-%-Erläuterung prüfen (steht in <details>).
  await page.locator("summary", { hasText: "Varianzanteil" }).first().click();
  await expect(page.getByText(/ergeben die Anteile 100 %/).first()).toBeVisible();
});
