import { test, expect } from "@playwright/test";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";

/**
 * GUM/Monte-Carlo (passiv) gegen die ECHTE Engine.Host:
 * Projekt anlegen -> passive GUM-Methode (Monte-Carlo) wählen -> Messmodell
 * erfassen -> speichern -> laden -> erneut sichtbar. Verifiziert ZUSÄTZLICH die
 * harte Invariante: für die noch passive Monte-Carlo-Methode wird KEINE
 * Berechnung ausgelöst oder fälschlich angezeigt; die App macht transparent,
 * dass die Auswertung Top-down bleibt. (Die aktive GUF-Auswertung deckt
 * gum-guf-evaluate.spec.ts ab.)
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Passives GUM-Messmodell (Monte-Carlo) erfassen -> speichern/laden -> keine Berechnung", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  // 1. Basisprojekt (Top-down) laden.
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // 2. Auf der Berechnungsseite die (noch passive) Monte-Carlo-Methode wählen.
  await page.getByRole("link", { name: /Berechnung/ }).click();
  // exact: true — sonst kollidiert das Label mit dem MethodKindBadge
  // (aria-label "Unsicherheitsmethode TopDown") im Seitenkopf.
  await page.getByLabel("Unsicherheitsmethode", { exact: true }).selectOption("GumMonteCarlo");

  // 3. Transparenz: vorbereitet, aber Berechnung noch nicht aktiv.
  await expect(page.getByText("GUM vorbereitet — Berechnung noch nicht aktiv")).toBeVisible();
  await expect(page.getByText("Berechnung läuft weiterhin Top-down")).toBeVisible();

  // 4. Messmodell erfassen: Gleichung + eine Eingangsgröße.
  await page.getByLabel("Messgleichung").fill("rho = m / V");
  await page.getByRole("button", { name: "Eingangsgröße hinzufügen" }).click();
  await page.getByLabel("Symbol", { exact: true }).fill("m");

  // 5. Es darf KEIN (GUF/MC-)Ergebnis erscheinen — wir haben nicht gerechnet.
  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("Noch kein Ergebnis")).toBeVisible();

  // 6. Speichern (echte Engine schreibt die Datei).
  const savePath = path.join(os.tmpdir(), `messunsicherheit-gum-${Date.now()}.json`);
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Speicherpfad").fill(savePath);
  await page.getByRole("button", { name: /^Speichern$/ }).click();
  // Kein ^-Anker: dem Text geht im <p> ein CheckCircle2-Icon (führendes
  // Leerzeichen) voraus. "Gespeichert:" mit Doppelpunkt ist eindeutig (die MRU
  // nutzt "Gespeichert <Datum>" ohne Doppelpunkt).
  await expect(page.getByText(/Gespeichert:/)).toBeVisible({ timeout: 15_000 });
  expect(fs.existsSync(savePath)).toBe(true);

  // Die persistierte Datei trägt das Messmodell (additiv, nicht berechnet).
  const persisted = JSON.parse(fs.readFileSync(savePath, "utf8"));
  expect(persisted.methodKind).toBe("GumMonteCarlo");
  expect(persisted.measurementModel.equation).toBe("rho = m / V");
  expect(persisted.measurementModel.inputQuantities[0].symbol).toBe("m");

  // 7. Frisch laden -> Messmodell bleibt erhalten.
  await page.getByLabel("Projektpfad").fill(savePath);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await page.getByRole("link", { name: /Berechnung/ }).click();
  await expect(page.getByLabel("Unsicherheitsmethode", { exact: true })).toHaveValue("GumMonteCarlo");
  await expect(page.getByLabel("Messgleichung")).toHaveValue("rho = m / V");
  await expect(page.getByText("GUM vorbereitet — Berechnung noch nicht aktiv")).toBeVisible();

  fs.unlinkSync(savePath);
});
