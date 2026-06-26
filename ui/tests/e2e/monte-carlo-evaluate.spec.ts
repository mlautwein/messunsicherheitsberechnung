import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Monte-Carlo Welle 3 (aktive Auswertung) gegen die ECHTE Engine.Host:
 * Beispielprojekt laden -> Methode = Monte Carlo -> additives Messmodell
 * y = a + b erfassen -> „Monte-Carlo starten“ -> Ergebnis, 95-%-Intervall und
 * Histogramm werden aus der Engine-Antwort angezeigt. Es wird im Frontend nichts
 * gerechnet (auch das Histogramm kommt fertig aus der Engine).
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Monte-Carlo-Messmodell erfassen -> Simulation starten -> Ergebnis, Intervall & Histogramm sichtbar", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // 1. Basisprojekt laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // 2. Methode = Monte Carlo (aktiv in Welle 3).
  await page.getByRole("link", { name: /Berechnung/ }).click();
  await page.getByLabel("Unsicherheitsmethode", { exact: true }).selectOption("GumMonteCarlo");

  // 3. Additives Messmodell y = a + b mit Normalverteilungen.
  await page.getByLabel("Messgleichung").fill("y = a + b");
  await page.getByRole("button", { name: "Eingangsgröße hinzufügen" }).click();
  await page.getByRole("button", { name: "Eingangsgröße hinzufügen" }).click();

  await page.getByLabel("Symbol", { exact: true }).nth(0).fill("a");
  await page.getByLabel("Schätzwert").nth(0).fill("10");
  await page.getByLabel("Standardunsicherheit").nth(0).fill("4");

  await page.getByLabel("Symbol", { exact: true }).nth(1).fill("b");
  await page.getByLabel("Schätzwert").nth(1).fill("20");
  await page.getByLabel("Standardunsicherheit").nth(1).fill("3");

  // 4. Simulation starten (echte Engine, montecarlo:run).
  await page.getByRole("button", { name: "Monte-Carlo starten" }).click();

  // 5. Ergebnis, 95-%-Intervall und Histogramm erscheinen (Werte aus der Engine).
  // Auf den Hauptinhalt scopen: dieselben Labels erscheinen zusätzlich in der
  // Ergebnis-Rail (complementary), was sonst eine Strict-Mode-Kollision gibt.
  const main = page.getByRole("main");
  await expect(page.getByTestId("mc-histogram")).toBeVisible({ timeout: 30_000 });
  await expect(main.getByText("95-%-Überdeckungsintervall")).toBeVisible();
  await expect(main.getByText("Mittelwert", { exact: true })).toBeVisible();

  // Methode unübersehbar als Monte-Carlo gekennzeichnet (Panel + Rail).
  await expect(page.getByText("Monte-Carlo").first()).toBeVisible();
});
