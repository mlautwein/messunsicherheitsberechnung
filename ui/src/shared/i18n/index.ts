/**
 * Leichtgewichtiges, typgeprüftes i18n (docs/17 §5).
 *
 * Bewusste Alternative zu i18next („technisch gleichwertige Lösung"):
 *  - Schlüsselparität DE/EN wird zur COMPILE-Zeit erzwungen (Messages-Typ),
 *  - Live-Umschaltung über den settings-store (Zustand re-rendert),
 *  - Fallback: jede unbekannte Sprache fällt auf Deutsch (Quellsprache),
 *  - Interpolation über Funktions-Einträge im Katalog (typsicher).
 *
 * `language` (UI-Texte) ist strikt getrennt von `locale` (Zahlen-/Datums-
 * format) — beide unabhängig in den Einstellungen.
 */
import { de, type Messages } from "./messages.de";
import { en } from "./messages.en";
import { useSettingsStore, type AppLanguage } from "@/stores/settings-store";

export type { Messages };
export type { AppLanguage };

export const catalogs: Record<AppLanguage, Messages> = { de, en };

/** Katalog zur Sprache; alles außer "en" fällt auf die Quellsprache Deutsch. */
export function getMessages(language: string | null | undefined): Messages {
  return language === "en" ? en : de;
}

/** Aktiver Katalog (re-rendert bei Sprachwechsel). */
export function useT(): Messages {
  const language = useSettingsStore((s) => s.language);
  return getMessages(language);
}

/** Anzeige-Label für einen Vertrags-Token; unbekannte Tokens bleiben verbatim. */
export function tokenLabel(messages: Messages, token: string): string {
  return messages.tokens[token] ?? token;
}
