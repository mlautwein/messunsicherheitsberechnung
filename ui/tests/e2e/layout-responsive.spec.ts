import { test, expect } from "@playwright/test";

/**
 * Regressionstest für den Shell-Layoutdefekt (docs/17 §2.1, Teil A1):
 * Im Bereich 1024–1279 px dürfen Sidebar, Inhalt und Ergebnis-Rail nicht
 * untereinander umbrechen. Die Rail ist auf schmalen Fenstern als
 * Mini-Leiste präsent (nie ganz weg) und öffnet als Overlay (Teil A2).
 */
test.describe("Responsive Shell-Layout", () => {
  test("1100 px: Sidebar, Inhalt und Mini-Rail liegen nebeneinander", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/");

    const sidebar = page.getByRole("navigation", { name: "Hauptnavigation" });
    const main = page.getByRole("main");
    const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });

    await expect(sidebar).toBeVisible();
    await expect(main).toBeVisible();
    await expect(rail).toBeVisible();

    const [sideBox, mainBox, railBox] = await Promise.all([
      sidebar.boundingBox(),
      main.boundingBox(),
      rail.boundingBox(),
    ]);
    expect(sideBox && mainBox && railBox).toBeTruthy();

    // Nebeneinander: gleiche Oberkante, aufsteigende x-Positionen.
    expect(Math.abs(sideBox!.y - mainBox!.y)).toBeLessThan(4);
    expect(Math.abs(mainBox!.y - railBox!.y)).toBeLessThan(4);
    expect(mainBox!.x).toBeGreaterThan(sideBox!.x);
    expect(railBox!.x).toBeGreaterThan(mainBox!.x);
    // Kein Umbruch: Rail beginnt rechts vom Inhalt, nicht darunter.
    expect(railBox!.y).toBeLessThan(mainBox!.y + mainBox!.height / 2);

    // Stufe S: Sidebar und Rail sind INITIAL eingeklappt (schmale Leisten).
    expect(sideBox!.width).toBeLessThan(80);
    expect(railBox!.width).toBeLessThan(80);
  });

  test("1100 px: Sidebar lässt sich manuell öffnen und bleibt geöffnet (Persistenz)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/");

    const sidebar = page.getByRole("navigation", { name: "Hauptnavigation" });
    expect((await sidebar.boundingBox())!.width).toBeLessThan(80);

    // Manuell öffnen — Nutzerentscheidung übersteuert die Automatik.
    // toHaveCSS wartet das Ende der width-Transition ab.
    await page.getByRole("button", { name: "Navigation ausklappen" }).click();
    await expect(sidebar).toHaveCSS("width", "240px");

    // Entscheidung überlebt einen Reload (persistiert).
    await page.reload();
    await expect(sidebar).toHaveCSS("width", "240px");
  });

  test("1100 px: Rail öffnet als Overlay und schließt mit Escape", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await page.goto("/");

    await page.getByRole("button", { name: "Ergebnisleiste ausklappen", exact: true }).click();
    const overlay = page.getByRole("dialog", { name: "Ergebnisübersicht" });
    await expect(overlay).toBeVisible();
    await expect(overlay.getByText("Noch kein Ergebnis")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(overlay).not.toBeVisible();
  });

  test("1440 px: Rail ist inline ausgeklappt und einklappbar (persistiert)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
    await expect(rail.getByText("Ergebnis", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Ergebnisleiste einklappen", exact: true }).click();
    await expect(page.getByRole("button", { name: "Ergebnisleiste ausklappen", exact: true })).toBeVisible();

    // Zustand überlebt einen Reload (ui-store, persistiert).
    await page.reload();
    await expect(page.getByRole("button", { name: "Ergebnisleiste ausklappen", exact: true })).toBeVisible();
  });
});
