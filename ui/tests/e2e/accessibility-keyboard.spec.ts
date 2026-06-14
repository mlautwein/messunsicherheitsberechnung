import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

test.describe("Accessibility & Keyboard Excellence", () => {
  test.beforeEach(async ({ page }) => {
    await enableDemoData(page);
  });

  test("ResultRail Overlay: per Tastatur öffnen, Escape schließt und Fokus kehrt zurück", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Ergebnisleiste ausklappen", exact: true });
    await trigger.focus();
    await page.keyboard.press("Enter");

    const overlay = page.getByRole("dialog", { name: "Ergebnisübersicht" });
    await expect(overlay).toBeVisible();
    await expect(overlay).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(overlay).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });

  test("InfoTip: per Tastatur öffnen und schließen", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Demo öffnen" }).click();
    const sidebar = page.getByRole("navigation", { name: "Hauptnavigation" });
    await sidebar.getByRole("link", { name: /Validierung/ }).click();

    const referenceLabel = page.locator("label").filter({ hasText: "Referenzverzeichnis" });
    const trigger = referenceLabel.getByRole("button", {
      name: "Was passiert bei der Validierung?",
    });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tooltip")).toContainText("Inline-Validierung");

    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).not.toBeVisible();
    await expect(trigger).toBeFocused();
  });

  test("Tabelleneditor: Zeile per Tastatur hinzufügen und löschen, Fokus bleibt sinnvoll", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Demo öffnen" }).click();
    const sidebar = page.getByRole("navigation", { name: "Hauptnavigation" });
    await sidebar.getByRole("link", { name: /Bias \/ Referenz/ }).click();

    const add = page.getByRole("button", { name: "Komponente hinzufügen" });
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Zusatzkomponente 3 Name")).toBeFocused();

    const componentsTable = page.getByRole("table", { name: "Komponenten" });
    const deleteFirst = componentsTable.getByLabel("Zeile 1 löschen");
    await deleteFirst.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Zusatzkomponente 1 Name")).toBeFocused();
  });
});
