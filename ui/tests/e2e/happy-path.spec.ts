import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Kompletter Happy Path gegen die ECHTE Engine.Host:
 * Engine verbunden -> Projekt laden -> Berechnen -> Ergebnis in der Result-Rail.
 * Es wird nichts gemockt; alle Werte stammen aus der Engine.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Laden -> Berechnen -> Ergebnis (echte Engine)", async ({ page }) => {
  await page.goto("/");

  // 1. Engine-Health ist real verbunden (Status erscheint in Statusleiste + Dashboard-Karte).
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // 2. Projekt laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // 3. Berechnen.
  await page.getByRole("link", { name: /Berechnung/ }).click();
  await page.getByRole("button", { name: /^Berechnen$/ }).click();

  // 4. Ergebnis aus der Engine erscheint in der Result-Rail (de-DE Dezimalkomma).
  const rail = page.getByRole("complementary", { name: "Ergebnisuebersicht" });
  await expect(rail.getByText("0,2693")).toBeVisible({ timeout: 15_000 });
  await expect(rail.getByText("0,5385")).toBeVisible();

  // Dashboard spiegelt die letzte Berechnung + Warnungszahl.
  await page.getByRole("link", { name: /Dashboard/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();
});
