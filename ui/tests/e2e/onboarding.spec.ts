import { test, expect } from "@playwright/test";

/**
 * Geführtes Onboarding (docs/17 §3.2/§3.3): leichtgewichtige Schrittkarten auf
 * dem Dashboard, abgeleitet aus dem Projektstatus. Persistenz (weggeklickt) im
 * ui-store.
 */
test.describe("Geführtes Onboarding", () => {
  test("zeigt sechs Schritte mit Fortschritt und springt zum aktiven Schritt", async ({ page }) => {
    await page.goto("/");

    const onboarding = page.getByTestId("onboarding-card-system");
    await expect(onboarding).toBeVisible();

    // Sechs Schrittkarten.
    await expect(onboarding.getByTestId("onboarding-steps").getByRole("listitem")).toHaveCount(6);
    // Fortschritt 0/6 ohne Projekt; erster Schritt ist aktiv.
    await expect(onboarding.getByText("0 von 6 Schritten")).toBeVisible();
    await expect(page.getByTestId("onboarding-step-projekt")).toHaveAttribute("data-state", "active");

    // CTA des aktiven Schritts führt zur Projektseite.
    await expect(
      page.getByTestId("onboarding-step-projekt").getByRole("link"),
    ).toHaveAttribute("href", "/projekt");
  });

  test("Wegklicken blendet das Onboarding aus und es bleibt nach Reload aus", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByTestId("onboarding-card-system")).toBeVisible();
    await page.getByRole("button", { name: "Onboarding ausblenden" }).click();
    await expect(page.getByTestId("onboarding-card-system")).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("onboarding-card-system")).toHaveCount(0);
  });
});
