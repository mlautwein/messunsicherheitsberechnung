import { test, expect } from "@playwright/test";
import path from "node:path";

const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Projekt laden -> Dashboard zeigt MRU-Eintrag -> MRU-Klick laedt Projekt", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  await page.getByRole("link", { name: /Dashboard/ }).click();
  await expect(page.getByText("Zuletzt geöffnete Projekte")).toBeVisible();
  await expect(page.getByText(SAMPLE_PROJECT)).toBeVisible();

  await page.reload();
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Zuletzt geöffnete Projekte")).toBeVisible();

  await page.getByRole("button", { name: /Projekt öffnen Synthetisches Beispielprojekt/ }).click();
  await page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("link", { name: /^Berechnung/ }).click();

  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^Berechnen$/ })).toBeVisible();
});
