import { test, expect } from "@playwright/test";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";

/**
 * Kompletter Happy Path gegen die ECHTE Engine.Host:
 * verbunden -> Projekt laden -> Berechnen -> Ergebnis -> Rechenweg -> Export.
 * Nichts gemockt; alle Werte stammen aus der Engine, Trace-Strings verbatim,
 * der Bericht wird von der Engine geschrieben.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Laden -> Berechnen -> Rechenweg -> Export (echte Engine)", async ({ page }) => {
  await page.goto("/");

  // 1. Engine real verbunden.
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // 2. Projekt laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // 3. Berechnen.
  await page.getByRole("link", { name: /Berechnung/ }).click();
  await page.getByRole("button", { name: /^Berechnen$/ }).click();

  // 4. Ergebnis (de-DE Dezimalkomma) in der Result-Rail.
  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("0,2693", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(rail.getByText("Top-Komponente")).toBeVisible();
  await expect(rail.getByText("Bias").first()).toBeVisible();
  await expect(rail.getByText(/63,22/).first()).toBeVisible();

  // 5. Rechenweg: verbatim Engine-Strings (Dezimalpunkt).
  await page.getByRole("link", { name: /Rechenweg anzeigen/ }).click();
  await expect(page.getByText("0.163299316186 mg/L").first()).toBeVisible({ timeout: 15_000 });

  // 6. Export ueber die echte Engine — Datei wird von der Engine geschrieben.
  const exportPath = path.join(os.tmpdir(), `messunsicherheit-e2e-${Date.now()}.pdf`);
  await page.getByRole("link", { name: /^Export/ }).click();
  await page.getByLabel("Zielpfad").fill(exportPath);
  await page.getByRole("button", { name: /Bericht exportieren/ }).click();

  await expect(page.getByText("Bericht geschrieben.")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(exportPath)).toBeVisible();

  // 7. Die Engine hat die Datei tatsaechlich erzeugt.
  expect(fs.existsSync(exportPath)).toBe(true);
  fs.unlinkSync(exportPath);
});
