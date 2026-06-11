/**
 * Zentrale deutsche UI-Texte (Phase 2.1, minimal).
 * Spaeter optional auf i18next umstellbar; die Berechnung bleibt davon unberuehrt.
 */
export const strings = {
  appName: "Messunsicherheit",
  nav: {
    dashboard: "Dashboard",
    projekt: "Projekt",
    praezision: "Praezision",
    bias: "Bias / Referenz",
    berechnung: "Berechnung",
    rechenweg: "Rechenweg",
    validierung: "Validierung",
    export: "Export",
    einstellungen: "Einstellungen",
  },
  navGroups: {
    workspace: "Arbeitsbereich",
    projekt: "Projekt",
    auswertung: "Auswertung",
    ausgabe: "Ausgabe",
    system: "System",
  },
  shell: {
    noProject: "Kein Projekt geladen",
    resultRailEmpty: "Noch kein Ergebnis",
    resultRailHint: "Ergebnis erscheint nach der Berechnung.",
    warningsEmpty: "Keine Warnungen",
    engineConnected: "Engine verbunden",
    engineConnecting: "Verbindung wird hergestellt …",
    engineDisconnected: "Engine getrennt",
  },
} as const;
