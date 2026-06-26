import { test, expect, type Page } from "@playwright/test";
import path from "node:path";

const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

test("Hilfeboxen sind auf Präzision, Bias und Export sichtbar", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });
  const nav = page.getByRole("navigation", { name: "Hauptnavigation" });

  await nav.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible({
    timeout: 15_000,
  });

  await nav.getByRole("link", { name: /Präzision/ }).first().click();
  await expect(page.getByRole("heading", { name: "Präzision", exact: true })).toBeVisible();
  await expectHelpRegion(page, "Was muss ich hier eintragen?", "Einzelwerte:");

  await nav.getByRole("link", { name: /Bias/ }).first().click();
  await expect(page.getByRole("heading", { name: "Bias / Referenz", exact: true })).toBeVisible();
  await expectHelpRegion(page, "Was muss ich hier eintragen?", "Einzelreferenz:");

  await nav.getByRole("link", { name: /^Export/ }).first().click();
  await expect(page.getByRole("heading", { name: "Export", exact: true })).toBeVisible();
  await expectHelpRegion(page, "Was enthält der Bericht?", "Export ist der letzte Schritt");
});

async function expectHelpRegion(page: Page, name: string, visibleText: string) {
  const region = page.getByRole("region", { name }).first();
  await expect(region).toBeVisible();
  const button = region.getByRole("button", { name });
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", /true|false/);
  if ((await button.getAttribute("aria-expanded")) === "false") {
    await button.click();
  }
  await expect(region.getByText(new RegExp(escapeRegExp(visibleText)))).toBeVisible();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
