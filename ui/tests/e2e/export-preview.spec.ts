import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Exportvorschau gegen die ECHTE Engine (POST /v1/reports:render):
 * Demo laden -> berechnen -> Export -> Vorschau laden und Format wechseln.
 * Verifiziert, dass der Inhalt aus der Engine kommt (strukturierte Abschnitte,
 * JSON-Rohinhalt, CSV-Tabelle) und PDF nur als Engine-Hinweis erscheint.
 */
test("Exportvorschau: Demo -> Berechnung -> Vorschau (PDF/JSON/CSV)", async ({ page }) => {
  await enableDemoData(page);
  await page.goto("/");

  // Demo öffnen.
  await page.getByTestId("first-run-cards").getByRole("button", { name: "Demo öffnen" }).click();
  await expect(page.getByText("Synthetische Daten").first()).toBeVisible();

  // Über den Nächster-Schritt-Link zur Berechnung; echte Engine-Berechnung.
  await page.getByTestId("next-step-card").getByRole("link").click();
  await expect(page).toHaveURL(/\/berechnung/);
  await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).click();
  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("Erweiterte Unsicherheit")).toBeVisible({ timeout: 15_000 });

  // Zum Export — über die Hauptnavigation (eindeutig; ein „Export"-Eintrag),
  // statt eines ungescopten /^Export/-Locators, der auf Dashboard-Flächen
  // (Checklisten-Schritt, Schnellaktion) mehrdeutig wird.
  await page
    .getByRole("navigation", { name: "Hauptnavigation" })
    .getByRole("link", { name: /^Export/ })
    .click();
  await expect(page.getByTestId("report-preview")).toBeVisible();

  // Vorschau laden (Default-Format PDF) -> strukturierter Inhalt + PDF-Hinweis.
  await page.getByTestId("report-preview-load").click();
  await expect(page.getByTestId("report-preview-content")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Strukturierte Vorschau" })).toBeVisible();
  await expect(page.getByText("Ergebnis").first()).toBeVisible();
  await expect(page.getByTestId("report-preview-pdf-notice")).toBeVisible();
  // Bei PDF kein Roh-JSON/CSV im Client.
  await expect(page.getByTestId("report-preview-json")).toBeHidden();

  // Auf JSON wechseln -> Roh-JSON aus der Engine.
  await page.getByTestId("preview-format-json").click();
  await expect(page.getByTestId("report-preview-json")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("report-preview-json")).toContainText("reportId");

  // Auf CSV wechseln -> Tabellenansicht aus dem Engine-CSV.
  await page.getByTestId("preview-format-csv").click();
  await expect(page.getByTestId("report-preview-csv-table")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("report-preview-csv-table")).toContainText("Section");
});
