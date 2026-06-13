/** Routenpfade als Konstanten (eine Quelle fuer Navigation und Router). */
export const routes = {
  dashboard: "/",
  projekt: "/projekt",
  projektWizard: "/projekt/neu",
  praezision: "/praezision",
  bias: "/bias",
  berechnung: "/berechnung",
  rechenweg: "/rechenweg",
  validierung: "/validierung",
  vergleich: "/vergleich",
  export: "/export",
  einstellungen: "/einstellungen",
} as const;

export type RouteKey = keyof typeof routes;
