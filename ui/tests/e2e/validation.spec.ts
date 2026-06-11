import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Validierung gegen die ECHTE Engine.Host: laedt das Beispielprojekt, fuehrt die
 * Inline- + Referenzvalidierung ueber das echte Referenzverzeichnis aus und
 * prueft das von der Engine gelieferte Aggregat (Status + Suiten/Faelle). Es
 * wird nichts gemockt und nichts nachgerechnet.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");
const REFERENCE_DIR = path.resolve(process.cwd(), "..", "samples", "reference-validation");

test("Validierung mit echtem Referenzverzeichnis", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // Projekt laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // Validierung mit Referenzverzeichnis ausfuehren.
  await page.getByRole("link", { name: /Validierung/ }).click();
  await page.getByLabel("Referenzverzeichnis").fill(REFERENCE_DIR);
  await page.getByRole("button", { name: /Validierung ausfuehren/ }).click();

  // Inline-Fall der Engine.
  await expect(page.getByText("Inline-Projekt")).toBeVisible({ timeout: 20_000 });

  // Referenz-Aggregat der echten Engine: 10 Suiten, 11 Faelle (umfasst Nordtest,
  // hand-berechnete und Dummy-Suiten), Gesamtstatus sichtbar.
  await expect(page.getByText(/11 Faelle/)).toBeVisible();
  await expect(page.getByText(/10 Suiten/)).toBeVisible();
  await expect(page.getByText("Gesamtstatus:")).toBeVisible();
  await expect(page.getByText(/Nordtest/)).toBeVisible();
});
