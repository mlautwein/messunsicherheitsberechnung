import os from "node:os";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Demo-Flow gegen die ECHTE Engine (docs/17 §4, Teil C + Abschlussdurchgang):
 * Ein Klick lädt das synthetische Demoprojekt vollständig; verifiziert werden
 * Provenance-Badge, Berechnungsergebnis, exakt EINE gewollte Warnung,
 * Rechenweg und Export.
 */
test("Demo öffnen -> Berechnung -> Warnung -> Rechenweg -> Export", async ({ page }) => {
  await enableDemoData(page);
  await page.goto("/");

  // First-Run-Einstieg: Demo öffnen.
  await page.getByTestId("first-run-cards").getByRole("button", { name: "Demo öffnen" }).click();

  // Provenance-Badge ist dauerhaft sichtbar (Header), Checkliste + nächster Schritt.
  await expect(page.getByText("Synthetische Daten").first()).toBeVisible();
  await expect(page.getByTestId("project-checklist")).toBeVisible();
  const nextStep = page.getByTestId("next-step-card");
  await expect(nextStep).toContainText("Berechnung ausführen");

  // Über den Nächster-Schritt-Link zur Berechnung; echte Engine-Berechnung.
  await nextStep.getByRole("link").click();
  await expect(page).toHaveURL(/\/berechnung/);
  await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).click();

  // Berechnungsergebnis in der Rail vorhanden (Engine-Werte, keine UI-Rechnung).
  const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
  await expect(rail.getByText("Erweiterte Unsicherheit")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Unsicherheitsbudget").first()).toBeVisible({ timeout: 15_000 });

  // Genau EINE gewollte Demo-Warnung (precision.too-few-values, docs/17 §4.3).
  await expect(page.getByText("precision.too-few-values").first()).toBeVisible();
  await expect(page.getByText(/^Warnungen \(1\)$/)).toBeVisible();

  // Dashboard 3.0 als zentrale Arbeitsoberfläche: Status, Empfehlungen, Health, Top-Komponenten.
  await page.getByRole("link", { name: /^Dashboard/ }).first().click();
  await expect(page.getByTestId("dashboard-status")).toContainText("Letzte Berechnung");
  await expect(page.getByTestId("dashboard-status")).toContainText("6/7");
  await expect(page.getByTestId("dashboard-recommendations")).toContainText("Warnungen prüfen");
  await expect(page.getByTestId("dashboard-recommendations")).toContainText("Bericht exportieren");
  await expect(page.getByTestId("dashboard-health-summary")).toContainText("1 Warnung");
  await expect(page.getByTestId("dashboard-top-components")).toBeVisible();

  // Rechenweg vorhanden (verbatim Engine-Trace).
  await page.getByRole("link", { name: "Rechenweg", exact: true }).click();
  await expect(page).toHaveURL(/\/rechenweg/);
  await expect(page.getByText("Formel-ID").first()).toBeVisible();

  // Badge bleibt über die Navigation hinweg sichtbar.
  await expect(page.getByText("Synthetische Daten").first()).toBeVisible();

  // Export möglich: Engine schreibt die Datei, UI bestätigt.
  const exportPath = path.join(os.tmpdir(), `messunsicherheit-demo-e2e-${Date.now()}.pdf`);
  await page.getByRole("link", { name: /^Export/ }).click();
  await expect(page.getByTestId("export-prerequisites")).toBeVisible();
  await page.getByLabel("Zielpfad").fill(exportPath);
  await page.getByRole("button", { name: /Bericht exportieren/ }).click();
  await expect(page.getByText("Bericht geschrieben.")).toBeVisible();
});
