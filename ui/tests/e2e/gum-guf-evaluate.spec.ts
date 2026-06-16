import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * GUM/GUF Welle 2 (aktive Auswertung) gegen die ECHTE Engine.Host:
 * Projekt laden -> Methode GUM/GUF wählen -> additives Messmodell y = a + b
 * erfassen -> „GUF berechnen“ -> Sensitivitäten + Unsicherheitsbudget werden aus
 * der Engine-Antwort angezeigt. Es wird im Frontend nichts gerechnet.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("GUM/GUF-Messmodell erfassen -> GUF berechnen -> Budget & Sensitivitäten sichtbar", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // 1. Basisprojekt laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // 2. GUM/GUF-Methode wählen (aktiv in Welle 2).
  await page.getByRole("link", { name: /Berechnung/ }).click();
  await page.getByLabel("Unsicherheitsmethode", { exact: true }).selectOption("GumGuf");

  // 3. Additives Messmodell y = a + b erfassen.
  await page.getByLabel("Messgleichung").fill("y = a + b");

  await page.getByRole("button", { name: "Eingangsgröße hinzufügen" }).click();
  await page.getByRole("button", { name: "Eingangsgröße hinzufügen" }).click();

  await page.getByLabel("Symbol", { exact: true }).nth(0).fill("a");
  await page.getByLabel("Schätzwert").nth(0).fill("10");
  await page.getByLabel("Standardunsicherheit").nth(0).fill("4");

  await page.getByLabel("Symbol", { exact: true }).nth(1).fill("b");
  await page.getByLabel("Schätzwert").nth(1).fill("20");
  await page.getByLabel("Standardunsicherheit").nth(1).fill("3");

  // 4. GUF berechnen (echte Engine, gum:evaluate).
  await page.getByRole("button", { name: "GUF berechnen" }).click();

  // 5. Sensitivitäten + Budget erscheinen (Werte aus der Engine).
  const budget = page.getByTestId("gum-budget");
  await expect(budget).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("gum-sensitivities")).toBeVisible();
  await expect(page.getByTestId("gum-trace")).toBeVisible();

  // Dominanter Beitrag a (Varianzanteil 64 %), b (36 %).
  await expect(budget.getByText(/64/)).toBeVisible();
  await expect(budget.getByText(/36/)).toBeVisible();

  // Methode unübersehbar als GUM/GUF gekennzeichnet.
  await expect(page.getByText("GUM/GUF").first()).toBeVisible();
});
