import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * P0 Datenverlust-Stopp (E2E): Eine Aenderung an den Projektdaten muss sichtbar
 * als "ungespeichert" markiert werden. Ein frisch geladenes Projekt ist sauber.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");
const DIRTY_HINT = "ungespeicherte Änderungen";

test("Aenderung erzeugt einen Dirty-Hinweis im Header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();

  // Frisch geladen -> sauber, kein Hinweis.
  await expect(page.getByLabel(DIRTY_HINT)).toHaveCount(0);

  // Praezisionswert aendern -> Projekt wird "dirty".
  await page.getByRole("link", { name: /Präzision/ }).click();
  const firstReplicate = page.getByLabel("Wiederholmessung 1");
  await firstReplicate.fill("11,0");
  await firstReplicate.blur();

  // Dirty-Hinweis erscheint im Header.
  await expect(page.getByLabel(DIRTY_HINT)).toBeVisible();
});
