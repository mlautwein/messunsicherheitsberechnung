import { test, expect } from "@playwright/test";

test("Neues Projekt erstellen -> Wizard durchlaufen -> Berechnungsseite", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByRole("link", { name: /Neues Projekt/ }).click();
  await expect(page.getByRole("heading", { name: "Projekt-Wizard" })).toBeVisible();

  await page.getByRole("button", { name: /Nordtest Single Reference/ }).click();
  await page.getByLabel("Projektname").fill("E2E Wizard Projekt");
  await page.getByLabel("Autor").fill("Playwright");

  await page.getByRole("button", { name: /Weiter/ }).click();
  await expect(page.getByText("Praezisionsmodus waehlen")).toBeVisible();
  await page.getByRole("radio", { name: "Replicates" }).click();

  await page.getByRole("button", { name: /Weiter/ }).click();
  await expect(page.getByText("Biasmodus waehlen")).toBeVisible();
  await page.getByRole("radio", { name: "SingleReference" }).click();

  await page.getByRole("button", { name: /Weiter/ }).click();
  await expect(page.getByRole("heading", { name: "Replikate" })).toBeVisible();
  await page.getByRole("button", { name: /Replikat hinzufuegen/ }).click();
  await page.getByLabel("Replikat 1").fill("10,0");
  await page.getByLabel("Replikat 1").blur();

  await page.getByRole("button", { name: /Referenz hinzufuegen/ }).click();
  await page.getByLabel("Referenz 1 Name").fill("CRM E2E");
  await page.getByLabel("Referenz 1 Name").blur();
  await page.getByLabel("Referenz 1 beobachtete Werte").fill("10,2; 10,1");
  await page.getByLabel("Referenz 1 beobachtete Werte").blur();
  await page.getByLabel("Referenz 1 Referenzwert").fill("10,0");
  await page.getByLabel("Referenz 1 Referenzwert").blur();
  await page.getByLabel("Referenz 1 u_ref").fill("0,05");
  await page.getByLabel("Referenz 1 u_ref").blur();

  await page.getByRole("button", { name: /Weiter/ }).click();
  await expect(page.getByText("Praezisionswerte n")).toBeVisible();
  await expect(page.getByText("Referenzwerte n")).toBeVisible();

  await page.getByRole("button", { name: /Weiter/ }).click();
  await page.getByRole("button", { name: /Zur Berechnungsseite wechseln/ }).click();

  await expect(page.getByRole("heading", { name: "Berechnung" })).toBeVisible();
  // Projektname steht auch im Header; auf den Main-Bereich eingrenzen, sonst
  // strict-mode violation (zwei Treffer), sobald der Header gerendert ist.
  await expect(page.getByRole("main").getByText("E2E Wizard Projekt")).toBeVisible();
  await expect(page.getByText("Noch nicht berechnet").first()).toBeVisible();
});
