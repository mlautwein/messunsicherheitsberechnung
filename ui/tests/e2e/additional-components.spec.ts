import { test, expect } from "@playwright/test";
import path from "node:path";

const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Projekt laden -> Zusatzkomponente bearbeiten -> neu berechnen", async ({ page }) => {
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

  await page.getByRole("link", { name: /Bias \/ Referenz/ }).click();
  await page.getByRole("button", { name: /Komponente hinzufügen/ }).click();
  await page.getByLabel("Zusatzkomponente 1 Name").fill("Probenvorbereitung");
  await page.getByLabel("Zusatzkomponente 1 Standardunsicherheit").fill("0,1");
  await page.getByLabel("Zusatzkomponente 1 Standardunsicherheit").blur();
  await page.getByLabel("Zusatzkomponente 1 Quelle").fill("E2E");
  await page.getByLabel("Zusatzkomponente 1 Quelle").blur();

  await expect(page.getByText("Noch nicht berechnet").first()).toBeVisible();
  await expect(rail.getByText("Noch kein Ergebnis")).toBeVisible();

  await page.getByRole("link", { name: /Berechnung aktualisieren/ }).click();
  await page.getByRole("button", { name: /Berechnung aktualisieren/ }).click();
  await expect(rail.getByText("Kombinierte Standardunsicherheit")).toBeVisible({ timeout: 15_000 });
});
