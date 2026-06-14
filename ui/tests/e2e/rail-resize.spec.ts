import { test, expect } from "@playwright/test";

/**
 * Resizable ResultRail (docs/17 §2.3, UX-P2): nur im ausgeklappten Inline-Zustand
 * auf breiten Fenstern (≥1280 px). Drag-Handle + Tastatur, Persistenz im ui-store.
 */
test.describe("ResultRail Resize", () => {
  test("Tastatur ändert die Breite und sie überlebt einen Reload", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const handle = page.getByRole("separator", { name: /Breite der Ergebnisleiste/ });
    await expect(handle).toBeVisible();
    await expect(handle).toHaveAttribute("aria-orientation", "vertical");
    // Default-Breite (entspricht dem bisherigen festen Wert).
    await expect(handle).toHaveAttribute("aria-valuenow", "320");

    await handle.focus();
    await page.keyboard.press("Home"); // Minimum
    await expect(handle).toHaveAttribute("aria-valuenow", "280");
    await page.keyboard.press("End"); // Maximum
    await expect(handle).toHaveAttribute("aria-valuenow", "520");

    // Persistenz: die Breite überlebt einen Reload (ui-store/localStorage).
    await page.reload();
    const handleAfter = page.getByRole("separator", { name: /Breite der Ergebnisleiste/ });
    await expect(handleAfter).toHaveAttribute("aria-valuenow", "520");
  });

  test("Drag am Handle verbreitert die Rail", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const rail = page.getByRole("complementary", { name: "Ergebnisübersicht" });
    const handle = page.getByRole("separator", { name: /Breite der Ergebnisleiste/ });
    await expect(handle).toBeVisible();

    const before = (await rail.boundingBox())!.width;
    const box = (await handle.boundingBox())!;
    // Nach links ziehen → Rail wird breiter.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 80, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();

    const after = (await rail.boundingBox())!.width;
    expect(after).toBeGreaterThan(before);
  });
});
