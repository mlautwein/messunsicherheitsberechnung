import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Echte Engine im E2E: Die UI bearbeitet nur Projekt-Eingabedaten.
 * Nach Aenderung wird das alte Ergebnis verworfen; die neue Berechnung laeuft
 * erst wieder per Engine-Button.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Projekt laden -> Praezisionswert aendern -> neu berechnen", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  await page.getByRole("link", { name: /Berechnung/ }).click();
  await page.getByRole("button", { name: /^Berechnen$/ }).click();
  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("0,2693", { exact: true })).toBeVisible({ timeout: 15_000 });

  await page.getByRole("link", { name: /Präzision/ }).click();
  const firstReplicate = page.getByLabel("Wiederholmessung 1");
  await firstReplicate.fill("11,0");
  await firstReplicate.blur();

  await expect(page.getByText("Noch nicht berechnet").first()).toBeVisible();
  await expect(rail.getByText("Noch kein Ergebnis")).toBeVisible();

  await page.getByRole("link", { name: /Berechnung aktualisieren/ }).click();
  await page.getByRole("button", { name: /Berechnung aktualisieren/ }).click();
  await expect(rail.getByText("Kombinierte Standardunsicherheit")).toBeVisible({ timeout: 15_000 });
});
