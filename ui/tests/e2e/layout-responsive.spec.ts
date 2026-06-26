import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Regressionstest für den Shell-Layoutdefekt (docs/17 §2.1, Teil A1):
 * Im Bereich 1024–1279 px dürfen Sidebar, Inhalt und Ergebnis-Rail nicht
 * untereinander umbrechen. Die Rail ist auf schmalen Fenstern als
 * Mini-Leiste präsent (nie ganz weg) und öffnet als Overlay (Teil A2).
 */
test.describe("Responsive Shell-Layout", () => {
  test.beforeEach(async ({ page }) => {
    await enableDemoData(page);
  });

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

  test("Statusleiste bleibt nach Seitenwechseln am unteren Viewport-Rand", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 820 });
    await page.goto("/");

    const targets = [
      "Projekt",
      "Präzision",
      "Bias / Referenz",
      "Berechnung",
      "Validierung",
      "Export",
      "Einstellungen",
      "Dashboard",
    ];

    for (const name of targets) {
      await page.getByRole("link", { name: new RegExp(`^${escapeRegExp(name)}`) }).click();
      await expect(page.getByRole("main")).toBeVisible();
      const footerBox = await page.locator("footer").boundingBox();
      expect(footerBox, `Footer muss auf ${name} sichtbar sein`).toBeTruthy();
      expect(
        Math.abs(footerBox!.y + footerBox!.height - 820),
        `Statusleiste darf auf ${name} nicht nach oben rutschen`,
      ).toBeLessThanOrEqual(2);
    }
  });

  test("Statusleiste bleibt mit geladenem Projekt auf allen Arbeitsseiten unten", async ({ page }) => {
    const height = 820;
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/");
    await page
      .getByTestId("first-run-cards")
      .getByRole("button", { name: "Demo öffnen" })
      .click();
    await expect(page.getByText(/Nitrat in Trinkwasser/).first()).toBeVisible();

    const targets = [
      "Dashboard",
      "Projekt",
      "Präzision",
      "Bias / Referenz",
      "Berechnung",
      "Rechenweg",
      "Validierung",
      "Vergleich",
      "Export",
      "Einstellungen",
    ];
    const nav = page.getByRole("navigation", { name: "Hauptnavigation" });

    for (const name of targets) {
      await nav.getByRole("link", { name: new RegExp(`^${escapeRegExp(name)}`) }).click();
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByText("Engine verbunden").first()).toBeVisible();
      const footerBox = await page.locator("footer").boundingBox();
      expect(footerBox, `Footer muss auf ${name} sichtbar sein`).toBeTruthy();
      expect(
        Math.abs(footerBox!.y + footerBox!.height - height),
        `Statusleiste darf mit geladenem Projekt auf ${name} nicht nach oben rutschen`,
      ).toBeLessThanOrEqual(2);
    }
  });

  // Regression: Die kompakte BudgetChart in der Ergebnis-Rail rendert eine
  // visuell versteckte Wertetabelle. Lag `sr-only` direkt auf dem <table>,
  // klippte das Tabellen-Layout nicht und schob das gesamte Dokument ~520 px
  // nach rechts — auf JEDER Seite, sobald ein Ergebnis vorlag (sr-only-Wrapper-Fix).
  for (const width of [1280, 1600]) {
    test(`${width} px: kein horizontaler Dokument-Overflow nach Berechnung (Rail-Budget)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 860 });
      await page.goto("/");
      await page
        .getByTestId("first-run-cards")
        .getByRole("button", { name: "Demo öffnen" })
        .click();
      // Client-seitige Navigation hält den In-Memory-Projektentwurf.
      await page.getByTestId("next-step-card").getByRole("link").click();
      await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).first().click();
      await expect(
        page
          .getByRole("complementary", { name: "Ergebnisübersicht" })
          .getByText("Erweiterte Unsicherheit"),
      ).toBeVisible({ timeout: 25_000 });

      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollW,
        `Dashboard darf bei ${width} px nicht horizontal überlaufen (war ${overflow.scrollW} > ${overflow.clientW})`,
      ).toBeLessThanOrEqual(overflow.clientW + 2);
    });
  }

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

  // UX-P2: Auch die auf Maximalbreite (520 px) gezogene Rail darf das Dokument
  // nicht horizontal überlaufen lassen (docs/17 §2.3).
  for (const width of [1280, 1440, 1600]) {
    test(`${width} px: maximierte Rail-Breite erzeugt keinen horizontalen Overflow`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const handle = page.getByRole("separator", { name: /Breite der Ergebnisleiste/ });
      await expect(handle).toBeVisible();
      await handle.focus();
      await page.keyboard.press("End"); // maximale Breite
      await expect(handle).toHaveAttribute("aria-valuenow", "520");

      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(
        overflow.scrollW,
        `Bei ${width} px darf die maximierte Rail nicht überlaufen (war ${overflow.scrollW} > ${overflow.clientW})`,
      ).toBeLessThanOrEqual(overflow.clientW + 2);
    });
  }
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
