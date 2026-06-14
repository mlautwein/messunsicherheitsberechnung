import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Analyse-Welle gegen die ECHTE Engine:
 *  - Teil A: nach erfolgreicher Berechnung erscheint ein lokaler Historieneintrag
 *    (Trendpanel auf der Berechnungsseite + „Verlauf"-Karte im Dashboard).
 *  - Teil B: die u(c)-Kurve wird von der Engine berechnet und visualisiert
 *    (Top-down, kein GUM/Monte-Carlo); Crossover wird transparent behandelt.
 */
async function openDemoAndCalculate(page: import("@playwright/test").Page) {
  await enableDemoData(page);
  await page.goto("/");
  await page.getByTestId("first-run-cards").getByRole("button", { name: "Demo öffnen" }).click();

  const nextStep = page.getByTestId("next-step-card");
  await expect(nextStep).toContainText("Berechnung ausführen");
  await nextStep.getByRole("link").click();
  await expect(page).toHaveURL(/\/berechnung/);
  await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).click();

  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("Erweiterte Unsicherheit")).toBeVisible({ timeout: 15_000 });
}

test("Teil A: Berechnung erzeugt sichtbaren Historieneintrag", async ({ page }) => {
  await openDemoAndCalculate(page);

  // Trendpanel zeigt den Eintrag (Tabelle mit mindestens einer Datenzeile).
  const history = page.getByTestId("history-trend-panel");
  await expect(history).toBeVisible();
  await expect(history.getByRole("row")).not.toHaveCount(1); // Kopfzeile + >=1 Datenzeile

  // Dashboard-Karte „Verlauf" zeigt die Zusammenfassung.
  await page.getByRole("link", { name: /^Dashboard/ }).first().click();
  await expect(page.getByTestId("dashboard-history")).toContainText("Eintrag");
});

test("Teil B: u(c)-Kurve wird von der Engine berechnet und visualisiert", async ({ page }) => {
  await openDemoAndCalculate(page);

  const curve = page.getByTestId("curve-panel");
  await expect(curve).toBeVisible();
  await expect(curve).toContainText("Top-down");

  await curve.getByRole("button", { name: "Kurve berechnen" }).click();

  // Engine-Profilzeile erscheint; Tabellenfallback zeigt Stützstellen.
  await expect(curve.getByText(/Profil: iso-11352-2025/)).toBeVisible({ timeout: 15_000 });
  await curve.getByRole("button", { name: "Tabelle" }).click();
  await expect(page.getByTestId("curve-table").locator("tbody tr").first()).toBeVisible();
});
