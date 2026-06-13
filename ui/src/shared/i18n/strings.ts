/**
 * Legacy-Alias auf den deutschen Katalog.
 *
 * @deprecated Komponenten nutzen `useT()` aus `@/shared/i18n` (Live-Umschaltung
 * DE/EN). Dieser Alias bleibt nur für nicht sprachabhängige Verwendungen
 * (z. B. Test-Fixtures) erhalten und zeigt immer auf die Quellsprache.
 */
export { de as strings } from "./messages.de";
