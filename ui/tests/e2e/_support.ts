import type { Page } from "@playwright/test";

/**
 * Aktiviert die Demodaten-Einstellung, bevor die App das erste Mal lädt.
 *
 * Das synthetische Demoprojekt ist standardmäßig versteckt
 * (ui-store.showDemoData = false); Tests, die den Demo-Einstieg als schnelle
 * Projektquelle nutzen, schalten es vorab über den persistierten ui-store frei.
 * Muss VOR `page.goto(...)` aufgerufen werden.
 */
export async function enableDemoData(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const key = "messunsicherheit.ui";
    if (!window.localStorage.getItem(key)) {
      window.localStorage.setItem(
        key,
        JSON.stringify({ state: { showDemoData: true }, version: 1 }),
      );
    }
  });
}
