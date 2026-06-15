import { test, expect } from "@playwright/test";
import path from "node:path";

/**
 * Projektlebenszyklus (docs/20, E2E): Die App startet ohne Projekt; Öffnen
 * aktiviert ein Projekt; Schließen kehrt deterministisch in den projektlosen
 * Zustand zurück. Ungespeicherte Änderungen werden vor dem Schließen bestätigt.
 *
 * Keine Berechnungs-/Formel-/Engine-Änderung — reiner Workspace-Fluss.
 */
const SAMPLE_PROJECT = path.resolve(process.cwd(), "..", "samples", "projects", "example-project.json");

async function loadSampleProject(page: import("@playwright/test").Page) {
  await page.getByRole("link", { name: /Projekt/ }).first().click();
  await page.getByLabel("Projektpfad").fill(SAMPLE_PROJECT);
  await page.getByRole("button", { name: /^Laden$/ }).click();
  await expect(page.getByText("Synthetisches Beispielprojekt").first()).toBeVisible();
  await page.getByRole("link", { name: "Dashboard" }).first().click();
}

test.describe("Workspace-Projektlebenszyklus", () => {
  test("startet ohne Projekt und kehrt nach dem Schließen dorthin zurück", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

    const card = page.getByTestId("workspace-card");
    // Startzustand: kein Projekt geladen.
    await expect(card.getByTestId("workspace-status-badge")).toHaveText("Kein Projekt");
    await expect(card.getByRole("button", { name: "Neues Projekt" })).toBeVisible();
    await expect(card.getByRole("button", { name: "Projekt öffnen" })).toBeVisible();

    // Projekt öffnen → aktiver Workspace (synthetisches Beispiel → 'Demo').
    await loadSampleProject(page);
    await expect(card.getByTestId("workspace-status-badge")).toHaveText("Demo");
    await expect(card.getByRole("button", { name: "Projekt schließen" })).toBeVisible();

    // Schließen (sauber, keine Rückfrage) → zurück in den projektlosen Zustand.
    await card.getByRole("button", { name: "Projekt schließen" }).click();
    await expect(card.getByTestId("workspace-status-badge")).toHaveText("Kein Projekt");
    await expect(card.getByRole("button", { name: "Neues Projekt" })).toBeVisible();
  });

  test("fragt bei ungespeicherten Änderungen vor dem Schließen nach", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });

    await loadSampleProject(page);

    // Änderung an den Projektdaten → ungespeichert.
    await page.getByRole("link", { name: /Präzision/ }).click();
    const firstReplicate = page.getByLabel("Wiederholmessung 1");
    await firstReplicate.fill("11,0");
    await firstReplicate.blur();
    await expect(page.getByLabel("ungespeicherte Änderungen")).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).first().click();
    const card = page.getByTestId("workspace-card");

    // Schließen → Bestätigungsdialog; akzeptieren verwirft und schließt.
    page.once("dialog", (dialog) => {
      expect(dialog.type()).toBe("confirm");
      void dialog.accept();
    });
    await card.getByRole("button", { name: "Projekt schließen" }).click();

    await expect(card.getByTestId("workspace-status-badge")).toHaveText("Kein Projekt");
  });
});
