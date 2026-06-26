/**
 * Deutscher Nachrichtenkatalog (Quellsprache).
 *
 * Regeln (docs/17 §5):
 *  - Nur UI-Chrome. Engine-Strings (Warnungstexte, Trace, Explain, Berichte)
 *    werden NIE in Katalogen geführt — sie bleiben verbatim.
 *  - Vertrags-Tokens (Passed/Failed/…) werden unter `tokens` nur als
 *    ANZEIGE-Label gemappt; der Originaltoken bleibt im Detail sichtbar.
 *  - `messages.en.ts` muss exakt dieselbe Struktur haben (TypeScript erzwingt
 *    Schlüsselparität über das `Messages`-Typalias).
 */
export const de = {
  appName: "Messunsicherheit",
  common: {
    save: "Speichern",
    cancel: "Abbrechen",
    next: "Weiter",
    back: "Zurück",
    close: "Schließen",
    open: "Öffnen",
    browse: "Durchsuchen …",
    choose: "Wählen …",
    chooseTarget: "Ziel wählen …",
    retry: "Erneut versuchen",
    loading: "Lädt …",
    none: "Keins",
    dash: "—",
    yes: "Ja",
    no: "Nein",
    show: "Anzeigen",
    hide: "Ausblenden",
    showInFolder: "Im Ordner zeigen",
    expand: "Ausklappen",
    collapse: "Einklappen",
    optional: "optional",
    recommendation: "Empfehlung",
  },
  prerequisite: {
    noProjectReason: "Für diesen Schritt muss zuerst ein Projekt geladen oder angelegt sein.",
    noResultTitle: "Noch kein Ergebnis",
    noResultReason:
      "Dieser Bereich zeigt Ergebnisse der Engine — sie liegen erst nach einer Berechnung vor.",
    noResultHint: "Führe zuerst die Berechnung aus.",
    toCalculation: "Zur Berechnung",
  },
  errorBoundary: {
    title: "Etwas ist schiefgelaufen",
    message:
      "Diese Ansicht konnte nicht geladen werden. Lade die Anwendung neu, um fortzufahren. Zuletzt gespeicherte Projektdaten bleiben erhalten.",
    reload: "Neu laden",
  },
  nav: {
    dashboard: "Dashboard",
    projekt: "Projekt",
    praezision: "Präzision",
    bias: "Bias / Referenz",
    berechnung: "Berechnung",
    rechenweg: "Rechenweg",
    validierung: "Validierung",
    vergleich: "Vergleich",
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
    resultRailLabel: "Ergebnisübersicht",
    resultRailTitle: "Ergebnis",
    resultRailEmpty: "Noch kein Ergebnis",
    resultRailHint: "Ergebnis erscheint nach der Berechnung.",
    resultRailCollapse: "Ergebnisleiste einklappen",
    resultRailExpand: "Ergebnisleiste ausklappen",
    resultRailClose: "Ergebnisleiste schließen",
    resultRailResize: "Breite der Ergebnisleiste anpassen (Pfeiltasten, Pos1/Ende)",
    resultRailHeaderCollapse: "Rail-Steuerung im Header einklappen",
    resultRailHeaderExpand: "Rail-Steuerung im Header ausklappen",
    resultRailHeaderClose: "Rail-Steuerung im Header schließen",
    warningsEmpty: "Keine Warnungen",
    warnings: "Warnungen",
    engineConnected: "Engine verbunden",
    engineConnecting: "Verbindung wird hergestellt …",
    engineDisconnected: "Engine getrennt",
    unsavedChanges: "ungespeicherte Änderungen",
    themeLight: "Helles Design",
    themeDark: "Dunkles Design",
    sidebarLabel: "Hauptnavigation",
    sidebarCollapse: "Navigation einklappen",
    sidebarExpand: "Navigation ausklappen",
    skipToContent: "Zum Inhalt springen",
    mainLabel: "Hauptinhalt",
    statusBarLabel: "Statusleiste",
    warningHubLabel: "Warnungsdetails",
    headerControls: "Header",
    syntheticBadge: "Synthetische Daten",
    statusBar: {
      profile: "Profil",
      language: "Sprache",
      source: "Datenquelle",
      sourceDemo: "Demo",
      sourceReal: "Echt",
      calculated: "Berechnet",
      validated: "Validiert",
    },
  },
  methodKind: {
    title: "Aktiver Unsicherheitsansatz",
    label: "Methode",
    aria: (kind: string) => `Unsicherheitsmethode ${kind}`,
    values: {
      TopDown: "Top-down",
      GumGuf: "GUM GUF",
      GumMonteCarlo: "GUM Monte-Carlo",
      Hybrid: "Hybrid",
    },
  },
  gum: {
    methodSection: {
      title: "Methode & Messmodell",
      hint: "Wählt den Unsicherheitsansatz. Top-down ist der stabile Kern; GUM/GUF und Monte-Carlo sind aktive Beta-Funktionen, Hybrid ist nur vorbereitet.",
      label: "Unsicherheitsmethode",
    },
    methodDescriptions: {
      TopDown: "Empirisch aus Validierungs-/QC-Daten (ISO 11352). Wird aktiv berechnet.",
      GumGuf: "Bottom-up aus dem Messmodell (GUM/GUF). Aktiv, aber Beta/experimentell und noch nicht produktiv validiert.",
      GumMonteCarlo: "Verteilungsfortpflanzung (JCGM 101). Aktiv, aber Beta/experimentell und noch nicht produktiv validiert.",
      Hybrid: "Top-down-Anteile als Eingangsgrößen im GUM-Budget. Vorbereitet, aber nicht aktiv berechnet.",
    },
    preparedBadge: "Hybrid vorbereitet — Berechnung nicht aktiv",
    calcNotice: {
      title: "Hybrid ist vorbereitet",
      body: "Hybrid speichert das Messmodell und Top-down-Anteile, löst aber keine Hybrid-Berechnung aus. Für freigegebene Auswertung Top-down nutzen; GUF und Monte-Carlo sind separate Beta-Funktionen.",
    },
    help: {
      title: "Was ist ein GUM-Messmodell?",
      body: "Beim Bottom-up-Ansatz (GUM/JCGM 100) beschreibst du das Ergebnis Y als Funktion der Eingangsgrößen X1..Xn. GUF und Monte-Carlo können in dieser Beta aktiv ausgeführt werden, sind aber noch nicht produktiv validiert. Hybrid bleibt vorerst ein vorbereitetes Datenmodell.",
    },
    model: {
      title: "Messmodell (GUM)",
      hint: "Explizites Modell Y = f(X1..Xn). GUF und Monte-Carlo werten dieses Modell aktiv aus; Hybrid speichert es nur vorbereitend.",
      name: "Modellname",
      quantitySymbol: "Symbol der Ergebnisgröße",
      quantityName: "Name der Ergebnisgröße",
      outputUnit: "Einheit der Ergebnisgröße",
      equation: "Messgleichung",
      equationPlaceholder: "z. B. rho = m / V",
      equationNote: "Messgleichung für GUF/Monte-Carlo. Bei aktiver Auswertung wird sie in der Engine geparst und ausgewertet; im Hybrid-Modus bleibt sie vorbereitend gespeichert.",
    },
    inputs: {
      title: "Eingangsgrößen",
      hint: "Xi mit Schätzwert, Standardunsicherheit, Typ, Verteilung und optional Freiheitsgraden/Sensitivität.",
      add: "Eingangsgröße hinzufügen",
      remove: "Eingangsgröße entfernen",
      empty: "Noch keine Eingangsgrößen erfasst.",
      columns: {
        symbol: "Symbol",
        name: "Name",
        unit: "Einheit",
        estimate: "Schätzwert",
        standardUncertainty: "Standardunsicherheit",
        type: "Typ",
        distribution: "Verteilung",
        degreesOfFreedom: "Freiheitsgrade",
        sensitivity: "Sensitivität ci",
        source: "Quelle",
        description: "Beschreibung",
        actions: "Aktionen",
      },
    },
    uncertaintyType: {
      TypeA: "Typ A",
      TypeB: "Typ B",
      Hybrid: "Hybrid",
    },
    correlations: {
      title: "Korrelationen",
      hint: "Optional. Default unkorreliert. Koeffizient r ∈ [−1, +1]. Wird erfasst, nicht gerechnet.",
      add: "Korrelation hinzufügen",
      remove: "Korrelation entfernen",
      empty: "Unkorreliert (keine Korrelationen erfasst).",
      left: "Eingangsgröße A",
      right: "Eingangsgröße B",
      coefficient: "Koeffizient r",
      needTwo: "Mindestens zwei Eingangsgrößen nötig, um Korrelationen zu erfassen.",
    },
    monteCarlo: {
      title: "Monte-Carlo-Einstellungen",
      hint: "JCGM 101. Für Monte-Carlo-Läufe aktiv genutzt; im Hybrid-Modus nur vorbereitend gespeichert.",
      enable: "Monte-Carlo-Einstellungen erfassen",
      runs: "Läufe",
      seed: "Seed",
      coverageProbability: "Überdeckungswahrscheinlichkeit",
      intervalType: "Intervalltyp",
      convergenceTolerance: "Konvergenztoleranz",
      maxRuns: "Maximale Läufe",
    },
    intervalType: {
      Symmetric: "Symmetrisch",
      Shortest: "Kürzestes Intervall",
    },
    optional: "optional",
    guf: {
      title: "GUM/GUF-Auswertung",
      badge: "GUM/GUF Beta",
      subtitle:
        "Lineare Unsicherheitsfortpflanzung nach JCGM 100 aus dem Messmodell. Aktive Beta-Funktion; noch nicht produktiv validiert.",
      help: {
        title: "Was berechnet die GUF-Auswertung?",
        body: "Die Engine parst die Messgleichung, bildet numerische Sensitivitäten (zentrale Differenzen), kombiniert die Standardunsicherheit u_c = sqrt(Σ (c_i·u_i)²) und — falls Freiheitsgrade gepflegt sind — die effektiven Freiheitsgrade (Welch-Satterthwaite). Kein Monte-Carlo, keine Korrelations- oder Hybrid-Rechnung.",
      },
      noResult: "Noch keine GUF-Auswertung.",
      noResultHint: "Auf „GUF berechnen“ klicken, um das Messmodell auszuwerten.",
      evaluate: "GUF berechnen",
      evaluating: "Berechnet …",
      recalculate: "GUF neu berechnen",
      evaluated: "GUF-Ergebnis empfangen.",
      measurand: "Ergebnisgröße",
      combined: "Kombinierte Standardunsicherheit u_c",
      expanded: "Erweiterte Unsicherheit U",
      coverageFactor: "Erweiterungsfaktor",
      effectiveDof: "Effektive Freiheitsgrade ν_eff",
      effectiveDofNone: "nicht bestimmt",
      sensitivities: {
        title: "Sensitivitätskoeffizienten",
        hint: "c_i = ∂f/∂x_i über zentrale Differenzen am Evaluierungspunkt (Schätzwerte).",
        columns: {
          symbol: "Symbol",
          name: "Name",
          coefficient: "Koeffizient c_i",
          evaluationPoint: "Evaluierungspunkt x_i",
        },
      },
      budget: {
        title: "Unsicherheitsbudget",
        hint: "Beiträge je Eingangsgröße, absteigend nach Varianzanteil. Anteile summieren sich zu 100 %.",
        shareNote: "Varianzanteil = (c_i·u_i)² / u_c². Über alle Zeilen 100 %.",
        columns: {
          symbol: "Symbol",
          name: "Name",
          standardUncertainty: "u_i",
          sensitivity: "c_i",
          contribution: "Beitrag |c_i·u_i|",
          share: "Varianzanteil",
        },
      },
      welch: {
        title: "Welch-Satterthwaite",
        hint: "ν_eff = u_c⁴ / Σ ((c_i·u_i)⁴ / ν_i). Typ-B-Beiträge ohne Freiheitsgrade gelten als unendlich.",
      },
      trace: {
        title: "Trace",
        equation: "Messgleichung",
        evaluationPoint: "Evaluierungspunkt",
      },
    },
    mc: {
      title: "Monte-Carlo-Auswertung",
      badge: "Monte-Carlo Beta",
      subtitle:
        "Verteilungspropagation nach JCGM 101. Aktive Beta-Funktion mit fester Stichprobenzahl; noch nicht produktiv validiert.",
      help: {
        title: "Was berechnet die Monte-Carlo-Auswertung?",
        body: "Die Engine zieht je Eingangsgröße Stichproben aus ihrer Verteilung (Normal, Rechteck, Dreieck, U-förmig), wertet das Messmodell pro Lauf aus und baut die Ausgabeverteilung (Mittelwert, Standardunsicherheit, 95-%-Intervall, Quantile, Histogramm). Feste Stichprobenzahl, deterministischer Seed (reproduzierbar). Keine adaptive Konvergenz, keine Korrelationen, kein Hybrid.",
      },
      noResult: "Noch keine Monte-Carlo-Auswertung.",
      noResultHint: "Auf „Monte-Carlo starten“ klicken, um die Simulation auszuführen.",
      run: "Monte-Carlo starten",
      running: "Simuliert …",
      rerun: "Erneut simulieren",
      done: "Monte-Carlo-Ergebnis empfangen.",
      measurand: "Ergebnisgröße",
      mean: "Mittelwert",
      combined: "Standardunsicherheit u(y)",
      expanded: "Erweiterte Unsicherheit U",
      interval95: "95-%-Überdeckungsintervall",
      quantile2_5: "Quantil 2,5 %",
      quantile97_5: "Quantil 97,5 %",
      sampleCount: "Stichprobenzahl",
      seed: "Seed",
      histogram: {
        title: "Histogramm",
        empty: "Kein Histogramm vorhanden.",
        binsLabel: "Bins",
        frequency: "Häufigkeit",
        note: "Histogramm der Ausgabeverteilung — vollständig von der Engine geliefert (Default 50 Bins).",
      },
    },
  },
  stepStatus: {
    complete: "erledigt",
    incomplete: "offen",
    "optional-empty": "optional, leer",
    "not-required": "nicht erforderlich",
    stale: "veraltet",
  },
  steps: {
    stammdaten: "Stammdaten",
    praezision: "Präzisionsdaten",
    bias: "Bias / Referenzdaten",
    zusatzkomponenten: "Zusatzkomponenten",
    berechnung: "Berechnung",
    validierung: "Validierung",
    export: "Export",
  },
  nextStep: {
    title: "Nächster Schritt",
    allDone: "Alle Schritte erledigt.",
    goTo: (step: string) => `Weiter zu: ${step}`,
    stammdaten: "Stammdaten vervollständigen",
    praezision: "Präzisionsdaten erfassen",
    bias: "Bias-/Referenzdaten erfassen",
    zusatzkomponenten: "Zusatzkomponenten prüfen",
    berechnung: "Berechnung ausführen",
    berechnungStale: "Berechnung aktualisieren (Eingaben geändert)",
    validierung: "Validierung ausführen (optional)",
    export: "Bericht exportieren",
  },
  dashboard: {
    title: "Dashboard",
    subtitle: "Zentrale Arbeitsoberfläche für Status, Empfehlungen und nächste Aktionen.",
    engineStatus: "Engine-Status",
    loadedProject: "Geladenes Projekt",
    projectStatusSection: "Projektstatus",
    progress: "Fortschritt",
    progressHint: (percent: number) => `${percent} % abgeschlossen`,
    lastCalculation: "Letzte Berechnung",
    lastValidation: "Letzte Validierung",
    lastExport: "Letzter Export",
    warningsCount: "Anzahl Warnungen",
    errorsCount: "Fehler",
    missingStepsCount: "Fehlende Schritte",
    staleHint: "Eingaben geändert — Ergebnis veraltet",
    checklistTitle: "Ablauf-Checkliste",
    profileLabel: "Profil",
    welcomeTitle: "Willkommen bei Messunsicherheit",
    welcomeBody:
      "Diese Anwendung berechnet und dokumentiert die Messunsicherheit nach ISO 11352 / Nordtest TR 537 — aus Präzisions-, Bias- und Zusatzdaten, vollständig nachvollziehbar bis in den Rechenweg.",
    openDemo: "Demo öffnen",
    openDemoHint: "Synthetisches Beispielprojekt mit allen Funktionen",
    newProject: "Neues Projekt",
    newProjectHint: "Geführt mit dem Projektassistenten",
    loadProject: "Projekt laden",
    loadProjectHint: "Vorhandene Projektdatei öffnen",
    budgetTitle: "Unsicherheitsbudget",
    warningsByCategory: "Warnungen nach Kategorie",
    projectHealth: "Projektgesundheit",
    healthSummary: "Gesundheitsübersicht",
    budgetSection: "Unsicherheitsbudget",
    qualityIndicators: "Qualitätsindikatoren",
    quickActions: "Schnellaktionen",
    recommendations: "Handlungsempfehlungen",
    recommendationsEmpty: "Keine offenen Empfehlungen.",
    priority: (n: number) => `Priorität ${n}`,
    projectOverview: "Projektübersicht",
    projectStatus: "Projektstatus",
    validationStatus: "Validierung",
    exportStatus: "Exportstatus",
    statusReady: "bereit",
    statusMissingProject: "kein Projekt",
    statusOpen: "offen",
    statusStale: "neu berechnen",
    validationNotRun: "nicht ausgeführt",
    exportDone: "erfolgt",
    exportOpen: "offen",
    calculateNow: "Berechnen",
    openExport: "Exportieren",
    openTrace: "Rechenweg öffnen",
    openValidation: "Validierung öffnen",
    validateProject: "Validieren",
    topComponents: "Top-Komponenten",
    noMissingSteps: "Keine fehlenden Schritte.",
    noErrors: "Keine Fehler.",
    missingProjectStep: "Projekt laden oder erstellen",
    engineUnavailable: "Engine nicht erreichbar",
    calculationFailed: "Berechnung fehlgeschlagen",
    warningSummary: (count: number) =>
      count === 1 ? "1 Warnung im letzten Ergebnis." : `${count} Warnungen im letzten Ergebnis.`,
    errorSummary: (count: number) => (count === 1 ? "1 Fehler aktiv." : `${count} Fehler aktiv.`),
    recommendationDemoTitle: "Demo öffnen",
    recommendationDemoDetail: "Synthetisches Beispielprojekt laden und den kompletten Ablauf testen.",
    recommendationNewProjectTitle: "Neues Projekt anlegen",
    recommendationNewProjectDetail: "Mit dem Assistenten einen strukturierten Projektentwurf erstellen.",
    recommendationLoadProjectTitle: "Projekt laden",
    recommendationLoadProjectDetail: "Vorhandene Projektdatei öffnen und weiterbearbeiten.",
    recommendationEngineTitle: "Engine-Verbindung prüfen",
    recommendationEngineDetail: "Ohne Engine sind Berechnung, Validierung und Export nicht verfügbar.",
    recommendationNextStepDetail:
      "Öffne diesen Schritt, ergänze die fehlenden Angaben und fahre danach mit der Berechnung fort.",
    recommendationWarningsTitle: "Warnungen prüfen",
    recommendationWarningsDetail: (count: number) =>
      count === 1
        ? "Die letzte Berechnung enthält eine Warnung."
        : `Die letzte Berechnung enthält ${count} Warnungen.`,
    recommendationDominantTitle: "Dominante Budgetkomponente prüfen",
    recommendationDominantDetail: (label: string, percent: string) =>
      `${label} trägt ${percent} % zum Budget bei.`,
    recommendationValidationTitle: "Validierung ausführen",
    recommendationValidationDetail: "Validierung dokumentiert, ob Projekt und Referenzfälle bestanden sind.",
    recommendationExportTitle: "Bericht exportieren",
    recommendationExportDetail: "Der Auditbericht hält Ergebnis, Warnungen und Rechenweg fest.",
    recommendationOpen: "Öffnen",
    recommendationStart: "Starten",
    replaceWithDemoConfirm:
      "Das aktuelle Projekt hat ungespeicherte Änderungen. Demo trotzdem öffnen und den Entwurf ersetzen?",
  },
  recent: {
    title: "Zuletzt geöffnete Projekte",
    description: "Schneller Zugriff auf kürzlich geladene oder gespeicherte Projekte.",
    empty: "Noch keine zuletzt geöffneten Projekte.",
    missing: "Datei nicht gefunden",
    openProject: (name: string) => `Projekt öffnen ${name}`,
    removeFromList: (name: string) => `Aus Liste entfernen ${name}`,
    noAnalyte: "Keine Analyt-/Matrixangabe",
    hideError: "Fehler ausblenden",
    loadingProject: "Projekt wird geladen …",
    statusMissing: "Fehlt",
    statusSaved: "Gespeichert",
    statusOpened: "Geöffnet",
    timeUnknown: "Zeitpunkt unbekannt",
  },
  project: {
    title: "Projekt",
    subtitle: "Projekt öffnen oder erstellen und die Stammdaten für alle folgenden Schritte pflegen.",
    load: "Projekt laden",
    loadAction: "Laden",
    loading: "Lädt …",
    pathPlaceholder: "/Pfad/zu/projekt.json",
    loaded: "Geladenes Projekt",
    saveTitle: "Projekt speichern",
    saveAction: "Speichern",
    saving: "Speichert …",
    saved: (bytes: number) => `Gespeichert: ${bytes} Bytes`,
    name: "Name",
    profile: "Profil",
    method: "Methode",
    parameter: "Parameter",
    unit: "Einheit",
    pathLabel: "Projektpfad",
    savePathLabel: "Speicherpfad",
  },
  workspace: {
    title: "Arbeitsbereich",
    subtitle: "Projektlebenszyklus und aktueller Status.",
    noProjectTitle: "Kein Projekt geöffnet",
    noProjectHint:
      "Erstelle ein neues Projekt, öffne ein vorhandenes oder starte mit dem Demoprojekt.",
    loadedLabel: "Aktives Projekt",
    status: {
      none: "Kein Projekt",
      new: "Neu",
      modified: "Geändert",
      saved: "Gespeichert",
      demo: "Demo",
    },
    actions: {
      new: "Neues Projekt",
      open: "Projekt öffnen",
      demo: "Demo öffnen",
      save: "Speichern",
      saveAs: "Speichern unter",
      close: "Projekt schließen",
    },
    unsavedConfirm:
      "Es gibt ungespeicherte Änderungen. Trotzdem fortfahren? Nicht gespeicherte Änderungen gehen verloren.",
  },
  wizard: {
    title: "Neues Projekt",
    subtitle: "Geführt in sechs Schritten zum Projektentwurf.",
    step: (n: number) => `Schritt ${n}`,
    progressLabel: "Fortschritt im Projektassistenten",
    templateTitle: "Projektvorlage",
    templateHint: "Die Vorlage legt nur Struktur und Modi fest; Ergebnisse kommen von der Engine.",
    templates: {
      "demo-synthetic": {
        name: "Demoprojekt (synthetisch)",
        summary:
          "Vollständig befülltes Beispiel: Präzision, Bias mit Korrektur, Zusatzkomponenten.",
      },
      "iso-11352-standard": {
        name: "ISO 11352 Standard",
        summary: "Einzelwerte, keine Biasdaten, Profil iso-11352-2025.",
      },
      "nordtest-single-reference": {
        name: "Nordtest Einzelreferenz",
        summary: "Einzelwerte und eine Referenzmessung.",
      },
      "multiple-reference": {
        name: "Mehrere Referenzen",
        summary: "Einzelwerte und mehrere Referenzniveaus.",
      },
      empty: {
        name: "Leeres Projekt",
        summary: "Nur die Engine-Pflichtstruktur, ohne fachliche Werte.",
      },
    },
    stepNames: {
      info: "Projektinformationen",
      precisionMode: "Präzisionsmodus",
      biasMode: "Biasmodus",
      data: "Daten eingeben",
      summary: "Zusammenfassung",
      calculation: "Berechnung",
    },
    missingFieldsTitle: "Strukturelle Pflichtfelder fehlen",
    precisionModeTitle: "Präzisionsmodus wählen",
    precisionModeLabel: "Präzisionsmodus im Projektassistenten",
    biasModeTitle: "Biasmodus wählen",
    biasModeLabel: "Biasmodus im Projektassistenten",
    finishTitle: "Zur Berechnungsseite wechseln",
    finishHint: "Das Projekt liegt im lokalen Entwurf. Die nächste Aktion startet noch keine Berechnung.",
    finishAction: "Zur Berechnungsseite wechseln",
    summaryTitle: "Zusammenfassung",
    summaryDescription: "Beschreibung",
    summaryMethod: "Verfahren",
    summaryAnalyte: "Analyt",
    summaryMatrix: "Matrix",
    summaryPrecisionMode: "Präzisionsmodus",
    summaryPrecisionCount: "Präzisionswerte n",
    summaryBiasMode: "Biasmodus",
    summaryReferenceCount: "Referenzwerte n",
  },
  fields: {
    name: "Projektname",
    parameter: "Analyt",
    matrix: "Matrix",
    unit: "Einheit",
    methodName: "Verfahren",
    profileId: "Profil-ID",
  } as Record<string, string>,
  precision: {
    title: "Präzision",
    subtitle: "Streuungsdaten erfassen: Einzelwerte, Gruppen oder Spannweiten passend zum Modus.",
  },
  bias: {
    title: "Bias / Referenz",
    subtitle: "Referenzdaten, Korrekturmodus und zusätzliche Unsicherheitsbeiträge erfassen.",
  },
  components: {
    title: "Zusatzkomponenten",
  },
  editors: {
    addRow: "Zeile hinzufügen",
    emptyRows: "Noch keine Zeilen.",
    actionColumn: "Aktion",
    deleteRow: (n: number) => `Zeile ${n} löschen`,
    pasteHint:
      "Einfügen aus Excel/CSV ist möglich. Die UI speichert nur Eingabewerte und rechnet keine Kennzahlen.",
    structuralNotesTitle: "Strukturelle Hinweise",
    unit: "Einheit",
    name: "Name",
    precision: {
      title: "Präzisionsdaten",
      count: (n: number) => `n = ${n}`,
      unitAria: "Präzision Einheit",
      coversProcess: "Gesamten analytischen Prozess abgedeckt",
      modeLabel: "Präzisionsmodus",
      replicatesTitle: "Wiederholmessungen",
      addReplicate: "Wiederholmessung hinzufügen",
      valueHeader: "Wert",
      replicateAria: (n: number) => `Wiederholmessung ${n}`,
      groupsTitle: "Gepoolte Gruppen",
      addGroup: "Gruppe hinzufügen",
      groupHeader: "Gruppe",
      valuesHeader: "Werte",
      groupAria: (n: number) => `Präzisionsgruppe ${n}`,
      groupValuesAria: (n: number) => `Präzisionsgruppe ${n} Werte`,
      rangesTitle: "Spannweiten",
      addRange: "Spannweite hinzufügen",
      rangeHeader: "Spannweite",
      rangeNameAria: (n: number) => `Spannweite ${n} Name`,
      rangeAria: (n: number) => `Spannweite ${n}`,
      rangeCountAria: (n: number) => `Spannweite ${n} n`,
      noteNoReplicates: "Keine Wiederholmessungen erfasst.",
      noteGroupsUnnamed: "Gruppen ohne Namen sind strukturell unvollständig.",
      noteRangesPositive: "Spannweiten brauchen eine positive Anzahl n.",
    },
    bias: {
      title: "Bias-/Referenzdaten",
      count: (n: number) => `n beobachtete Werte = ${n}`,
      modeLabel: "Bias-Datenmodus",
      unitAria: "Bias Einheit",
      correctionMode: "Korrekturmodus",
      noneActive:
        "Keine Bias-/Referenzdaten aktiv. Es werden keine Referenzwerte im Frontend abgeleitet.",
      referencesTitle: "Referenzmessungen",
      addReference: "Referenz hinzufügen",
      referenceHeader: "Referenz",
      observedHeader: "beobachtete Werte",
      referenceValueHeader: "Referenzwert",
      referenceNameAria: (n: number) => `Referenz ${n} Name`,
      observedAria: (n: number) => `Referenz ${n} beobachtete Werte`,
      referenceValueAria: (n: number) => `Referenz ${n} Referenzwert`,
      uRefAria: (n: number) => `Referenz ${n} u_ref`,
      unitAriaRow: (n: number) => `Referenz ${n} Einheit`,
      noteSingleOne: "Einzelreferenz sollte strukturell genau eine Referenz enthalten.",
      noteRequired: "Für den gewählten Modus sind Referenzmessungen zu erfassen.",
      noteUnnamed: "Referenzen ohne Namen sind strukturell unvollständig.",
      noteNoObserved: "Referenzen ohne beobachtete Werte sind strukturell unvollständig.",
    },
    components: {
      title: "Zusatzkomponenten",
      count: (n: number) => `${n} Komponenten`,
      tableTitle: "Komponenten",
      addComponent: "Komponente hinzufügen",
      empty: "Noch keine Zusatzkomponenten.",
      suHeader: "Standardunsicherheit",
      distributionHeader: "Verteilung",
      sourceHeader: "Quelle",
      nameAria: (n: number) => `Zusatzkomponente ${n} Name`,
      suAria: (n: number) => `Zusatzkomponente ${n} Standardunsicherheit`,
      unitAria: (n: number) => `Zusatzkomponente ${n} Einheit`,
      distributionAria: (n: number) => `Zusatzkomponente ${n} Verteilung`,
      sourceAria: (n: number) => `Zusatzkomponente ${n} Quelle`,
      noteUnnamed: "Zusatzkomponenten ohne Namen sind strukturell unvollständig.",
      noteNumeric: "Standardunsicherheiten müssen numerisch sein.",
    },
    metadata: {
      title: "Projekt-Stammdaten",
      hint: "Strukturierte Projektdaten für die Engine. Fachliche Ergebnisse entstehen erst nach der Berechnung.",
      author: "Autor",
      remarks: "Bemerkungen",
    },
  },
  calculation: {
    title: "Berechnung",
    subtitle: "Projekt prüfen und die Engine-Berechnung starten; danach stehen Ergebnis und Rechenweg bereit.",
    notCalculated: "Noch nicht berechnet",
    notCalculatedHint:
      "Die Eingabedaten liegen lokal im Projektentwurf. Ergebnisse entstehen erst nach einer Engine-Berechnung.",
    noticeHint: "Eingaben werden lokal gespeichert. Die Berechnung läuft erst über die Engine.",
    calculate: "Berechnen",
    recalculate: "Berechnung aktualisieren",
    calculating: "Berechnet …",
    resultReceived: (profile: string) => `Ergebnis erhalten (Profil: ${profile}).`,
    showTrace: "Rechenweg anzeigen",
    noProjectTitle: "Kein Projekt geladen",
    noProjectHint: "Lege zuerst ein Projekt an oder lade eine vorhandene Projektdatei.",
    toProject: "Zur Projekt-Seite",
    combined: "Kombinierte Standardunsicherheit",
    expanded: "Erweiterte Unsicherheit",
    relative: "Relative Unsicherheit",
    coverage: (k: string) => `k = ${k}`,
  },
  trace: {
    title: "Rechenweg",
    subtitle: "Schritt-für-Schritt-Trace, verbatim aus der Engine.",
    emptyTitle: "Kein Rechenweg vorhanden",
    emptyHint: "Der Rechenweg erscheint nach einer Berechnung.",
    formulaId: "Formel-ID",
    source: "Quelle",
    rounding: "Rundung",
    inputs: "Eingaben",
    intermediates: "Zwischenergebnisse",
    result: "Ergebnis",
    textTrace: "Text-Trace",
    flowTitle: "TraceFlow",
    flowDescription:
      "DAG-Struktur aus den vorhandenen Trace-Daten. Die Darstellung erzeugt keine neuen Rechenwerte.",
    flowAriaLabel: "Interaktiver TraceFlow-Graph",
    flowZoomIn: "TraceFlow vergrößern",
    flowZoomOut: "TraceFlow verkleinern",
    flowFit: "TraceFlow einpassen",
    flowFallback: "Fallback-Liste",
    flowKinds: {
      input: "Eingabe",
      formula: "Formel",
      intermediate: "Zwischenwert",
      result: "Ergebnis",
    },
  },
  validation: {
    title: "Validierung",
    subtitle: "Projekt intern prüfen; optional zusätzlich Referenzfälle aus einem Ordner vergleichen.",
    referenceDir: "Referenzverzeichnis (optional)",
    referenceDirHint: "Ohne Verzeichnis läuft nur die Inline-Validierung des geladenen Projekts.",
    run: "Validierung ausführen",
    running: "Validiert …",
    overall: "Gesamtstatus",
    overviewTitle: "Suiten-Übersicht",
    suites: "Suiten",
    cases: "Fälle",
    inlineTitle: "Inline-Validierung",
    referenceTitle: "Referenzvalidierung",
    emptyRunTitle: "Noch keine Validierung",
    emptyRunHint: "Validierung ausführen, um Ergebnisse zu sehen.",
    casesCount: (n: number) => `${n} Fälle`,
    schemaErrors: "Schema-Fehler",
    reportIdLine: (id: string, generatedAt: string) => `Report-ID: ${id} · erzeugt ${generatedAt}`,
    missingWarnings: "Fehlende Warnungen",
    finalResults: "Endergebnisse (Soll/Ist)",
    intermediateResults: "Zwischenergebnisse (Soll/Ist)",
    metrics: "Metriken (Soll/Ist)",
    colName: "Name",
    colExpected: "Soll",
    colActual: "Ist",
    colUnit: "Einheit",
    colStatus: "Status",
    noReferenceDirTitle: "Kein Referenzordner gewählt",
    noReferenceDirHint: "Ohne Referenzordner läuft nur die Inline-Validierung des geladenen Projekts.",
    notRunTitle: "Referenzvalidierung nicht ausgeführt",
    notRunHint: "Starte die Validierung, um Ergebnisse aus dem gewählten Referenzordner zu sehen.",
    directory: "Verzeichnis",
  },
  export: {
    title: "Export",
    subtitle: "Bericht aus dem berechneten Projekt erzeugen; vorher Rechenweg und Zielpfad prüfen.",
    currentTitle: "Aktuelles Projekt & Ergebnis",
    exportTitle: "Bericht exportieren",
    format: "Format",
    targetPath: "Zielpfad",
    exportAction: "Bericht exportieren",
    exporting: "Exportiert …",
    written: "Bericht geschrieben.",
    path: "Pfad",
    size: "Größe",
    bytes: "Bytes",
    explanationLoading: "Rechenweg wird geladen … (Voraussetzung für den Export)",
    blockPrefix: "Export nicht möglich",
    blockExplainLoading: "Rechenweg wird noch geladen.",
    blockExplainFailed: "Rechenweg konnte nicht geladen werden. Bitte erneut laden.",
    blockPathMissing: "Zielpfad fehlt.",
    blockExportRunning: "Export läuft bereits.",
    explainReadyBadge: "Rechenweg verfügbar",
    explainReadyHint: "Export kann den Engine-Bericht erzeugen.",
    explainLoadingBadge: "Rechenweg wird geladen",
    explainLoadingHint: "Voraussetzung für den Export.",
    explainFailedHint: "Rechenweg fehlgeschlagen. Export bleibt deaktiviert.",
    explainRetry: "Rechenweg erneut laden",
    failureTimeout: "Timeout",
    failureDisconnected: "Engine getrennt",
    failureApi: "API-Fehler",
    failureGeneric: "Fehler",
    notPossibleTitle: "Export nicht möglich",
    notPossibleReason:
      "Der Bericht wird aus dem Engine-Ergebnis erzeugt — dafür muss ein Projekt berechnet sein.",
    notPossibleHint: "Erst ein Projekt laden und berechnen.",
    toCalculation: "Zur Berechnung",
    prerequisitesTitle: "Voraussetzungen",
    prereqProject: "Projekt geladen",
    prereqResult: "Berechnung vorhanden",
    prereqExplanation: "Rechenweg (Explain) geladen",
    contentsTitle: "Was enthält der Bericht?",
    contentsBody:
      "Der Bericht wird vollständig von der Engine erzeugt und enthält Projekt-Stammdaten, Eingabedaten, das Ergebnis (kombinierte und erweiterte Unsicherheit), alle Warnungen sowie den vollständigen Rechenweg. PDF ist der lesbare Auditbericht, JSON die maschinenlesbare Fassung, CSV eine tabellarische Zusammenfassung.",
    preview: {
      title: "Vorschau",
      description:
        "Sieh vor dem Export, was der Bericht enthält. Der Inhalt wird ausschließlich von der Engine erzeugt — im Browser wird nichts gerendert oder serialisiert.",
      formatLabel: "Vorschau-Format",
      variantLabel: "Variante",
      variantFull: "Vollständig",
      variantTechnical: "Technisch",
      variantManagement: "Management",
      load: "Vorschau laden",
      reload: "Vorschau aktualisieren",
      loading: "Vorschau wird geladen …",
      emptyTitle: "Noch keine Vorschau",
      emptyHint: "Format und Variante wählen und die Vorschau laden.",
      structuredTitle: "Strukturierte Vorschau",
      rawJsonTitle: "JSON (maschinenlesbar)",
      rawCsvTitle: "CSV-Tabelle",
      csvAsText: "Als Text anzeigen",
      csvAsTable: "Als Tabelle anzeigen",
      pdfNoticeTitle: "PDF-Dokument",
      pdfNotice:
        "Die Engine erzeugt das PDF beim Export. Die strukturierte Vorschau oben zeigt denselben Inhalt; das Binärdokument wird nicht im Browser erzeugt.",
      metaFormat: "Format",
      metaVariant: "Variante",
      metaSize: "Größe",
      metaType: "Inhaltstyp",
      sectionEmpty: "Keine Einträge.",
    },
  },
  scenario: {
    title: "Scenario Comparison",
    subtitle: "Basisprojekt und UI-Szenario nebeneinander berechnen.",
    auditNotice: "Analyseansicht – nicht Teil des Audit-Trails",
    create: "Aktuelles Projekt duplizieren",
    calculateBoth: "Beide Varianten berechnen",
    base: "Basisprojekt",
    scenario: "Szenario",
    editTitle: "Szenario ändern",
    scenarioName: "Szenarioname",
    measuredValue: "Messwert",
    firstAdditional: "Erste Zusatzkomponente",
    addComponent: "Szenario-Komponente hinzufügen",
    noProjectTitle: "Kein Projekt geladen",
    noProjectHint: "Lade oder erstelle ein Projekt, bevor du ein Szenario anlegst.",
    noScenario: "Noch kein Szenario angelegt.",
    resultValue: "Ergebniswert",
    combined: "Kombinierte Unsicherheit",
    expanded: "Erweiterte Unsicherheit",
    relative: "Relative Unsicherheit",
    displayDifference: "Anzeige-Differenz",
    metric: "Kennzahl",
    budgetStructure: "Budgetstruktur",
  },
  settings: {
    title: "Einstellungen",
    subtitle: "Anzeige und Engine-Verbindung.",
    appearance: "Darstellung",
    theme: "Design",
    themeLight: "Hell",
    themeDark: "Dunkel",
    language: "Sprache",
    languageHint: "(nur Oberfläche)",
    locale: "Anzeige-Locale",
    localeHint: "(nur Darstellung)",
    density: "Dichte",
    densityComfortable: "Komfortabel",
    densityCompact: "Kompakt",
    roundingTitle: "Rundung",
    roundingMode: "Rundungsmodus",
    roundingAuto: "Automatisch (GUM)",
    roundingManual: "Manuell",
    roundingAutoHint:
      "Nutzt die GUM-konforme Rundung der Engine (Unsicherheit zuerst, Messwert auf dieselbe Stelle).",
    roundingManualHint:
      "Feste Anzahl Nachkommastellen für die Anzeige. Ändert nur die Darstellung, nicht die Berechnung.",
    roundingDecimals: "Nachkommastellen",
    showDemoData: "Demodaten anzeigen",
    showDemoDataHint: "Blendet das synthetische Demoprojekt im Einstieg wieder ein.",
    engine: "Engine",
    enginePort: "Engine-Port",
    enginePortHint: "0 wählt automatisch einen freien Port; 5217 bleibt für Dev/Tests möglich.",
    persistenceErrorDismiss: "Persistenzfehler ausblenden",
    formulaProfilePath: "Formelprofil-Pfad",
    formulaProfilePlaceholder: "Standard: gebündelte data/formulas",
    fileDialogs: "Datei-Dialoge",
    defaultProjectDir: "Standard-Projektordner",
    defaultProjectDirPlaceholder: "Optionaler Startordner für Projektdateien",
    defaultExportDir: "Standard-Exportordner",
    defaultExportDirPlaceholder: "Optionaler Startordner für Berichtsexporte",
    referenceDir: "Referenzverzeichnis (optional)",
    referenceDirPlaceholder: "z. B. samples/reference-validation",
    diagnostics: "Diagnose",
    activeProfile: "Aktives Profil",
    activeProfileHint: "Aus dem Engine-Endpunkt profiles:describe geladen.",
    activeProfileUnavailable:
      "Profil-Metadaten nicht verfügbar (Engine-Endpunkt fehlt); statische Hilfetexte bleiben aktiv.",
    profileVersion: "Version",
    profileMethodKind: "Methodik",
    profilePrecisionModes: "Präzisionsmodi",
    profileBiasModes: "Bias-Modi",
    profileCorrectionModes: "Korrekturmodi",
    profileFormulaCount: "Dokumentierte Formeln",
  },
  errors: {
    unknown: "Unbekannter Fehler.",
    recommendations: {
      "project.not_found": {
        message: "Projektdatei wurde nicht gefunden.",
        recommendation:
          "Die Datei wurde verschoben oder gelöscht. Prüfe die Liste ‚Zuletzt geöffnet' oder suche die Datei neu.",
        actionLabel: "Zur Projekt-Seite",
      },
      "export_dir.invalid": {
        message: "Zielverzeichnis für den Export ist ungültig.",
        recommendation: "Der Zielordner existiert nicht. Wähle über ‚Ziel wählen …' einen anderen Ordner.",
      },
      "request.invalid_json": {
        message: "Anfrage ungültig (fehlerhaftes JSON oder Pflichtfeld).",
        recommendation: "Eingaben prüfen — vermutlich ist ein Zahlen- oder Pflichtfeld ungültig.",
      },
      "project.invalid": {
        message: "Projekt ist strukturell unbrauchbar.",
        recommendation: "Projektdatei prüfen oder ein neues Projekt über den Assistenten anlegen.",
        actionLabel: "Zur Projekt-Seite",
      },
      "calculation.failed": {
        message: "Berechnung fehlgeschlagen.",
        recommendation:
          "Die Eingabedaten reichen für das gewählte Profil nicht aus. Prüfe die offenen Schritte in der Projekt-Checkliste.",
        actionLabel: "Zum Dashboard",
      },
      "profile.unknown": {
        message: "Berechnungsprofil unbekannt.",
        recommendation: "Formelprofil-Pfad in den Einstellungen prüfen.",
        actionLabel: "Zu den Einstellungen",
      },
      "validation.failed": {
        message: "Validierung meldet einen Fehler.",
        recommendation: "Details im Validierungsbericht prüfen.",
      },
      "export.unknown_format": {
        message: "Unbekanntes Berichtsformat.",
        recommendation: "PDF, JSON oder CSV wählen.",
      },
      "reference_dir.invalid": {
        message: "Referenzverzeichnis ungültig.",
        recommendation: "Verzeichnis in den Einstellungen prüfen oder leer lassen.",
        actionLabel: "Zu den Einstellungen",
      },
      "method.unknown": {
        message: "Unbekannter Endpunkt.",
        recommendation: "Engine- und UI-Version passen nicht zusammen — App neu starten.",
      },
      "io.error": {
        message: "Ein-/Ausgabefehler.",
        recommendation: "Zugriffsrechte und freien Speicherplatz des Zielordners prüfen.",
      },
      "engine.internal": {
        message: "Interner Engine-Fehler.",
        recommendation: "Aktion wiederholen; tritt der Fehler erneut auf, App neu starten.",
      },
      "engine.unreachable": {
        message: "Engine nicht erreichbar.",
        recommendation:
          "Verbindung wird automatisch wiederhergestellt. Bleibt der Fehler, App neu starten und Engine-Port in den Einstellungen prüfen.",
        actionLabel: "Zu den Einstellungen",
      },
      "engine.timeout": {
        message: "Zeitüberschreitung bei der Engine.",
        recommendation: "Aktion erneut ausführen. Bei großen Datenmengen kann die Antwort länger dauern.",
      },
      "engine.version_mismatch": {
        message: "Engine-Vertragsversion passt nicht (erwartet 1.0).",
        recommendation: "App-Installation aktualisieren — UI und Engine stammen aus verschiedenen Versionen.",
      },
    } as Record<
      string,
      { message: string; recommendation?: string; actionLabel?: string }
    >,
  },
  warnings: {
    title: "Warnungen",
    none: "Keine Warnungen",
    categories: {
      precision: "Präzision",
      bias: "Bias / Referenz",
      validation: "Validierung",
      engine: "Engine",
      other: "Sonstige",
    },
    recommendations: {
      "precision.too-few-values":
        "Präzisionsseite öffnen und mehr passende Replikate, Gruppenwerte oder Spannweiten erfassen. Falls nur weniger Daten fachlich verfügbar sind, im Bericht begründen.",
      "precision.invalid-data":
        "Präzisionsmodus und Tabellenstruktur prüfen: Einzelwerte brauchen Messwerte, gepoolte Gruppen brauchen Gruppenwerte, Spannweiten brauchen positive Spannweiten und n.",
      "precision.range-factor-missing":
        "Spannweiten prüfen: Für die angegebene Wiederholungszahl n muss im Profil ein d2-Faktor vorhanden sein. Anderes n wählen oder Profil fachlich ergänzen.",
      "precision.unit-mismatch":
        "Einheit auf Projekt- und Präzisionsseite angleichen oder Daten vor dem Eintragen fachlich umrechnen; die UI rechnet keine Einheiten um.",
      "bias.no-data":
        "Bias-Seite prüfen: Wenn Richtigkeitsdaten fachlich verfügbar sind, passenden Modus wählen und Referenzen erfassen; sonst „Keine Biasdaten“ bewusst dokumentieren.",
      "bias.too-few-values":
        "Weitere beobachtete Werte zu den Referenzen erfassen oder im Bericht begründen, warum weniger Biasdaten belastbar sind.",
      "bias.invalid-data":
        "Referenzzeilen prüfen: Referenzwert, u_ref, Einheit und beobachtete Werte müssen vollständig und numerisch plausibel sein.",
      "bias.unit-mismatch":
        "Einheit von Biasdaten und Ergebnis angleichen. Referenz- und Ergebniswerte müssen vorab in dieselbe Einheit gebracht werden.",
      "bias.reference-unit-mismatch":
        "Einheit der betroffenen Referenzzeile an die Ergebniseinheit anpassen oder die Referenzdaten außerhalb der UI fachlich umrechnen.",
      "profile.unknown":
        "Einstellungen öffnen und Formelprofil-Pfad sowie Profil-ID der Stammdaten prüfen.",
      "validation.failed":
        "Validierungsseite öffnen und Failed-/Invalid-Details, Toleranzen und erwartete Warncodes prüfen.",
      "reference_dir.invalid":
        "Referenzverzeichnis in Einstellungen oder Validierung prüfen; für reine Inline-Validierung leer lassen.",
    } as Record<string, string>,
    prefixRecommendations: {
      precision: "Präzisionsdaten auf Modus, Anzahl, Einheit und Datenquelle prüfen.",
      bias: "Bias-/Referenzdaten auf Modus, Referenzwert, u_ref, beobachtete Werte und Einheit prüfen.",
      validation: "Validierungsbericht öffnen und betroffene Suite/Fall-Details prüfen.",
      profile: "Profil-ID, Formelprofil-Pfad und App-/Engine-Version abgleichen.",
      reference: "Referenzdatenquelle, Referenzverzeichnis und referenzierte Dateien prüfen.",
    } as Record<string, string>,
  },
  help: {
    whatToEnter: "Was muss ich hier eintragen?",
    projectMetadata: {
      title: "Projekt-Stammdaten",
      body: {
        intro:
          "Beginne hier: Die Stammdaten beschreiben, wofür die Messunsicherheitsbetrachtung gilt. Sie steuern Dokumentation und Datenzuordnung; Ergebnisse entstehen erst später in der Engine.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Projektname, Analyt, Matrix, Einheit und Verfahren stammen aus Methodenvalidierung, SOP, LIMS oder Prüfauftrag.",
              "Die Profil-ID verweist auf das fachlich freigegebene Formelprofil, zum Beispiel das gebündelte ISO-11352-Profil.",
              "Autor, Beschreibung und Bemerkungen dienen der Nachvollziehbarkeit im Auditbericht.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Einheiten nicht abkürzungsweise wechseln: Stammdaten, Präzision, Bias und Ergebnis sollten dieselbe Einheit verwenden.",
              "Analyt und Matrix so konkret eintragen, dass Referenz- und Validierungsdaten eindeutig zugeordnet werden können.",
              "Die Profil-ID nicht als Freitextbeschreibung nutzen; unbekannte Profile meldet die Engine als Fehler.",
            ],
          },
        ],
      },
    },
    precision: {
      title: "Was muss ich hier eintragen?",
      body: {
        intro:
          "Trage hier die Streuungsdaten des Verfahrens ein. Wähle den Modus nach der Datenquelle; die UI speichert Eingaben, die Engine wertet sie aus und meldet Warnungen.",
        sections: [
          {
            title: "Entscheidungshilfe",
            items: [
              "Einzelwerte: Einzelmesswerte liegen vor und gehören zu einem gemeinsamen Material oder Niveau.",
              "Gepoolte Gruppen: mehrere Serien, Tage, Niveaus oder Kontrollmaterialien sollen gemeinsam als Präzisionsbasis genutzt werden.",
              "Spannweiten: nur Spannweiten aus Doppel- oder Mehrfachbestimmungen sind dokumentiert.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Keine Mittelwerte statt Einzelwerte im Modus Einzelwerte eintragen.",
              "Nur Daten verwenden, die den gesamten analytischen Prozess abdecken, wenn der Haken entsprechend gesetzt ist.",
              "Einheiten nicht mischen; die UI nimmt keine automatische Umrechnung vor.",
            ],
          },
        ],
      },
      modes: {
        Replicates: {
          title: "Wann Einzelwerte?",
          body: {
            intro:
              "Nutze Einzelwerte, wenn einzelne Wiederholmessungen verfügbar sind und die Engine daraus die Präzisionsstreuung bestimmen soll.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Validierungsserie, Kontrollkartenstart, Ringversuchsvorbereitung oder Routine-QK mit vergleichbaren Bedingungen.",
                  "Einzelwerte in Ergebnis-Einheit, nicht bereits gerundete Kennzahlen.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Daten verschiedener Einheiten oder Matrizes nicht in dieselbe Liste kopieren.",
                  "Offensichtliche Ausreißer nicht still löschen; fachliche Ausreißerbehandlung außerhalb der UI dokumentieren.",
                ],
              },
            ],
          },
        },
        PooledGroups: {
          title: "Wann gepoolte Gruppen?",
          body: {
            intro:
              "Nutze gepoolte Gruppen, wenn Präzisionsdaten in fachlich getrennten Gruppen vorliegen, die gemeinsam bewertet werden sollen.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Tages-, Chargen-, Konzentrations- oder Kontrollmaterialgruppen aus Validierung oder Langzeit-QK.",
                  "Je Gruppe die zugehörigen Einzelwerte; die Gruppennamen sollten die Quelle eindeutig beschreiben.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Keine bereits gepoolte Standardabweichung als Einzelwert eintragen.",
                  "Gruppen nicht mischen, wenn Matrix, Einheit oder Messbereich fachlich nicht vergleichbar sind.",
                ],
              },
            ],
          },
        },
        Ranges: {
          title: "Wann Spannweiten?",
          body: {
            intro:
              "Nutze Spannweiten, wenn nur Spannweiten aus Doppel- oder Mehrfachbestimmungen dokumentiert sind.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Doppelbestimmungen aus Routine-QK, Methodenvalidierung oder historischer Spannweitenliste.",
                  "Pro Zeile die beobachtete Spannweite und die Anzahl der Wiederholungen n.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Nicht die Einzelwerte in das Spannweitenfeld kopieren; gemeint ist Max minus Min der Serie.",
                  "Nur n-Werte nutzen, für die das Profil einen d2-Faktor kennt; sonst bleibt die Engine-Warnung sichtbar.",
                ],
              },
            ],
          },
        },
      },
    },
    bias: {
      title: "Was muss ich hier eintragen?",
      body: {
        intro:
          "Trage hier ein, womit du die Richtigkeit des Verfahrens belegst. Referenzwert, Referenzunsicherheit und beobachtete Werte müssen fachlich zusammengehören und dieselbe Einheit verwenden.",
        sections: [
          {
            title: "Entscheidungshilfe",
            items: [
              "Keine Biasdaten: keine fachlich belastbaren Biasdaten vorhanden oder Bias wird bewusst nicht angesetzt.",
              "Einzelreferenz: ein CRM, ein Referenzmaterial oder ein repräsentatives Niveau liegt vor.",
              "Mehrere Referenzen: mehrere Referenzniveaus decken den Arbeitsbereich ab.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Referenzwert und beobachtete Werte in derselben Einheit erfassen.",
              "Referenzunsicherheit als Standardunsicherheit eintragen, nicht als erweiterte Unsicherheit ohne Umrechnung.",
              "Engine-Warnungen nicht durch UI-Hinweise interpretieren lassen; der Originaltext bleibt maßgeblich.",
            ],
          },
        ],
      },
      modes: {
        None: {
          title: "Keine Biasdaten",
          body: {
            intro:
              "Keine Biasdaten bedeutet: Für diesen Projektstand werden keine Bias-/Richtigkeitsdaten an die Engine übergeben.",
            sections: [
              {
                title: "Wann verwenden?",
                items: [
                  "Es gibt keine belastbare Referenzquelle für Matrix, Analyt oder Arbeitsbereich.",
                  "Die Betrachtung soll zunächst nur Präzision und Zusatzkomponenten dokumentieren.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Diesen Modus nicht wählen, nur weil Referenzdaten noch unbequem aufzubereiten sind.",
                  "Im Bericht prüfen, ob die Engine eine fehlende Biaskomponente als Warnung ausweist.",
                ],
              },
            ],
          },
        },
        SingleReference: {
          title: "Wann Einzelreferenz?",
          body: {
            intro:
              "Einzelreferenz passt, wenn ein fachlich repräsentativer Referenzwert mit beobachteten Messwerten vorliegt.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "CRM-Zertifikat, Referenzmaterial, Kontrollprobe oder Validierungsniveau mit bekanntem Zielwert.",
                  "Beobachtete Messwerte der eigenen Methode plus Standardunsicherheit des Referenzwerts.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Nicht mehrere Niveaus in eine Referenzzeile zusammenfassen.",
                  "Bei korrigierten Ergebnissen den Korrekturmodus bewusst setzen und dokumentieren.",
                ],
              },
            ],
          },
        },
        MultipleReferences: {
          title: "Wann mehrere Referenzen?",
          body: {
            intro:
              "Mehrere Referenzen sind sinnvoll, wenn mehrere Referenzniveaus den relevanten Messbereich abdecken.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Mehrere CRM-Niveaus, Aufstockniveaus, Ringversuchsniveaus oder Kontrollmaterialien.",
                  "Je Niveau eigener Referenzwert, Referenzunsicherheit, Einheit und beobachtete Werte.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Niveaus mit stark abweichender Matrix nicht ohne fachliche Begründung poolen.",
                  "Keine Referenzen ohne beobachtete Werte stehen lassen; sie sind strukturell unvollständig.",
                ],
              },
            ],
          },
        },
        Recovery: {
          title: "Wann Recovery?",
          body: {
            intro:
              "Recovery steht für Wiederfindungs- oder Aufstockversuche, bei denen ein bekannter Zusatz mit gemessenem Ergebnis verglichen wird.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Aufstockversuche aus Validierung, Matrix-Spikes oder Wiederfindungsprüfungen.",
                  "Der Referenzwert ist der erwartete bzw. zugesetzte Wert; beobachtete Werte sind die gemessenen Ergebnisse.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Prozent-Wiederfindungen nicht mit absoluten Ergebniswerten mischen.",
                  "Blindwert- oder Matrixkorrekturen außerhalb der UI fachlich konsistent dokumentieren.",
                ],
              },
            ],
          },
        },
        ExternalQualityControl: {
          title: "Bias aus externer Qualitätskontrolle",
          body: {
            intro:
              "Externe Qualitätskontrolle passt, wenn externe QK, Ringversuche oder Eignungsprüfungen als Richtigkeitsquelle genutzt werden.",
            sections: [
              {
                title: "Datenquelle",
                items: [
                  "Eignungsprüfungsberichte, externe Kontrollproben oder Anbieter-Zielwerte mit dokumentierter Unsicherheit.",
                  "Je Runde oder Niveau die eigenen Ergebnisse und der externe Referenzwert.",
                ],
              },
              {
                title: "Typische Fehler vermeiden",
                items: [
                  "Z-Scores oder Bewertungen nicht als Messwerte eintragen; benötigt werden Ergebniswerte.",
                  "Externe Zielwerte ohne Unsicherheitsangabe fachlich kennzeichnen und die Engine-Warnungen prüfen.",
                ],
              },
            ],
          },
        },
      },
      correctionMode: {
        title: "Wann Korrektur?",
        body: {
          intro:
            "Der Korrekturmodus dokumentiert, ob ein beobachteter Bias auf das berichtete Ergebnis angewendet wird. Die UI setzt nur den Modus; die Engine berechnet die Folgen.",
          sections: [
            {
              title: "Entscheidungshilfe",
              items: [
                "Keine Korrektur: Ergebnis bleibt unkorrektiert; Bias wird als Unsicherheitsbeitrag berücksichtigt.",
                "Korrigiertes Ergebnis: der beobachtete Bias soll vom berichteten Ergebnis abgezogen werden.",
                "Methodenkorrektur: die Methode enthält bereits eine fachlich festgelegte Korrektur.",
              ],
            },
            {
              title: "Typische Fehler vermeiden",
              items: [
                "Korrektur nicht doppelt anwenden: entweder im Messwert bereits korrigiert oder über den Modus dokumentiert.",
                "Korrekturentscheidung mit SOP, Validierungsbericht oder Laborregel begründen.",
              ],
            },
          ],
        },
      },
    },
    components: {
      title: "Was muss ich hier eintragen?",
      body: {
        intro:
          "Nutze Zusatzkomponenten nur für Beiträge, die noch nicht in Präzision oder Bias enthalten sind. So vermeidest du doppelte Unsicherheitsanteile im Bericht.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Kalibrierscheine, Volumenangaben, Reinheiten, Probenahme, Verdünnung, Temperatur oder andere SOP-Beiträge.",
              "Je Komponente wird eine Standardunsicherheit in Ergebnis-Einheit dokumentiert.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Keine Beiträge doppelt erfassen, wenn sie bereits in Präzisions- oder Biasdaten enthalten sind.",
              "Erweiterte Unsicherheiten aus Zertifikaten zuerst fachlich auf Standardunsicherheit zurückführen.",
              "Quelle und Verteilung so eintragen, dass der Auditbericht nachvollziehbar bleibt.",
            ],
          },
        ],
      },
    },
    calculation: {
      title: "Wie funktioniert die Berechnung?",
      body: {
        intro:
          "Ablauf: erst Projekt, Präzision und Bias prüfen, dann berechnen. Die UI übergibt den Projektstand an die Engine und zeigt Ergebnis, Budget, Warnungen und Rechenweg unverändert an.",
        sections: [
          {
            title: "Vor dem Start prüfen",
            items: [
              "Projekt-Stammdaten, Präzisionseinheit, Bias-Einheit und Ergebnis-Einheit passen zusammen.",
              "Der gewünschte Präzisions- und Biasmodus ist gesetzt und strukturell vollständig befüllt.",
              "Zusatzkomponenten enthalten Standardunsicherheiten und keine Ergebnis- oder Prozentwerte im falschen Maßstab.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Nach Eingabeänderungen das alte Ergebnis nicht weiterverwenden; die App markiert es als veraltet.",
              "Warnungen nicht ignorieren: Sie kommen aus der Engine und bleiben unverändert sichtbar.",
            ],
          },
        ],
      },
    },
    trace: {
      title: "Wie lese ich den Rechenweg?",
      body: {
        intro:
          "Der Rechenweg ist der Explain-Trace der Engine. Er zeigt Formel-IDs, Eingaben, Zwischenergebnisse, Rundung und Warnungen pro Schritt.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Alle Einträge stammen aus der letzten Engine-Berechnung und werden nicht im Frontend neu formuliert.",
              "Formel-IDs verweisen auf das verwendete Profil und helfen bei fachlicher Prüfung oder Review.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Trace-Zahlen nicht mit lokaler UI-Rundung verwechseln; der Trace zeigt Engine-Ausgaben.",
              "Bei Abweichungen zuerst prüfen, ob nach Eingabeänderungen neu berechnet wurde.",
            ],
          },
        ],
      },
    },
    validation: {
      title: "Was passiert bei der Validierung?",
      tip:
        "Ohne Referenzverzeichnis läuft nur die Inline-Validierung. Mit Verzeichnis prüft die Engine zusätzlich Referenzfälle mit erwarteten Ergebnissen, Toleranzen und Warncodes.",
      body: {
        intro:
          "Validierung prüft den aktuellen Projektstand in der Engine. Optional kann ein Referenzordner zusätzliche Testfälle mit Sollwerten, Toleranzen und Warncodes liefern.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Inline-Daten kommen aus dem geladenen Projekt.",
              "Referenzdaten liegen als Dateien im gewählten Referenzverzeichnis und enthalten Sollwerte, Toleranzen und erwartete Warncodes.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Referenzordner nicht mit dem Projektordner verwechseln.",
              "Warncode-Abweichungen als Testsignal lesen; die UI erzeugt keine eigenen Warncodes.",
              "Failed und Invalid unterscheiden: Failed ist eine fachliche Abweichung, Invalid ein nicht auswertbarer Testfall.",
            ],
          },
        ],
      },
    },
    export: {
      title: "Was enthält der Bericht?",
      body: {
        intro:
          "Export ist der letzte Schritt: Ein berechnetes Projekt und ein geladener Rechenweg werden von der Engine zu PDF, JSON oder CSV geschrieben.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Berichtsinhalte stammen aus Projekt, letzter Berechnung, Engine-Warnungen und geladenem Rechenweg.",
              "PDF ist lesbar, JSON maschinenlesbar, CSV tabellarisch.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Vor dem Export neu berechnen, wenn Eingaben geändert wurden.",
              "Zielpfad inklusive Dateiname und passender Erweiterung wählen.",
              "Engine-Warnungen im Bericht nicht als UI-Hinweise missverstehen; sie bleiben Originaldaten der Engine.",
            ],
          },
        ],
      },
    },
    settings: {
      title: "Was bewirken Einstellungen?",
      body: {
        intro:
          "Einstellungen betreffen Anzeige, Sprache, Engine-Verbindung und Standardordner. Sie ändern keine fachlichen Formeln und keine Engine-Warnungen.",
        sections: [
          {
            title: "Datenquelle",
            items: [
              "Sprache steuert nur UI-Texte; Locale steuert Zahlen- und Datumsdarstellung.",
              "Formelprofil-Pfad und Engine-Port bestimmen, welche Engine-Ressourcen erreichbar sind.",
              "Referenzverzeichnis wird für die optionale Referenzvalidierung verwendet.",
            ],
          },
          {
            title: "Typische Fehler vermeiden",
            items: [
              "Sprache und Locale nicht mit Berechnungsparametern verwechseln.",
              "Bei profile.unknown den Formelprofil-Pfad prüfen.",
              "Referenzverzeichnis leer lassen, wenn nur Inline-Validierung gewünscht ist.",
            ],
          },
        ],
      },
    },
    glossary: {
      title: "Glossar",
      body: {
        intro:
          "Kurze Begriffe für die fachliche Prüfung. Die Definitionen erklären die Anzeige und ersetzen keine Engine-Berechnung.",
        glossary: {
          title: "Begriffe",
          entries: [
            {
              term: "Standardunsicherheit",
              definition: "Unsicherheitsbeitrag als Standardabweichung ausgedrückt.",
            },
            {
              term: "kombinierte Standardunsicherheit",
              definition: "Gesamte Standardunsicherheit aus den berücksichtigten Beiträgen.",
            },
            {
              term: "erweiterte Unsicherheit",
              definition: "Berichtete Unsicherheit nach Anwendung des k-Faktors.",
            },
            {
              term: "k-Faktor",
              definition: "Erweiterungsfaktor des Profils für die berichtete Unsicherheit.",
            },
            {
              term: "Bias",
              definition: "Systematische Abweichung zwischen beobachtetem Wert und Referenzwert.",
            },
            {
              term: "Restunsicherheit",
              definition: "Unsicherheit, die nach einer Biaskorrektur als verbleibender Beitrag dokumentiert wird.",
            },
            {
              term: "Validierung",
              definition: "Prüfung eines Projekts oder Referenzfalls gegen definierte Erwartungen.",
            },
            {
              term: "Referenzwert",
              definition: "Fachlich vorgegebener Ziel- oder Zertifikatswert einer Referenzquelle.",
            },
            {
              term: "Toleranz",
              definition: "Zulässige Abweichung zwischen Soll- und Istwert in einem Validierungsfall.",
            },
          ],
        },
      },
    },
  },
  onboarding: {
    title: "Erste Schritte",
    intro: "Sechs Schritte von der Projektanlage bis zum fertigen Bericht.",
    dismiss: "Onboarding ausblenden",
    progress: (done: number, total: number) => `${done} von ${total} Schritten`,
    status: {
      done: "erledigt",
      active: "jetzt dran",
      todo: "offen",
    },
    steps: {
      projekt: {
        title: "Projekt anlegen",
        description: "Stammdaten und Methode erfassen.",
        cta: "Projekt anlegen",
      },
      messdaten: {
        title: "Messdaten eingeben",
        description: "Präzisions- und – je nach Modus – Bias-/Referenzdaten erfassen.",
        cta: "Daten erfassen",
      },
      berechnen: {
        title: "Berechnen",
        description: "Die Unsicherheit von der Engine berechnen lassen.",
        cta: "Zur Berechnung",
      },
      ergebnis: {
        title: "Ergebnis prüfen",
        description: "Rechenweg und Beiträge nachvollziehen.",
        cta: "Rechenweg öffnen",
      },
      validieren: {
        title: "Validieren",
        description: "Optional gegen Referenzfälle prüfen.",
        cta: "Zur Validierung",
      },
      exportieren: {
        title: "Exportieren",
        description: "Den Bericht aus der Engine erzeugen.",
        cta: "Zum Export",
      },
    },
  },
  demo: {
    openAction: "Demo öffnen",
    opened: "Demoprojekt geladen — alle Daten sind synthetisch.",
    templateName: "Demoprojekt (synthetisch)",
    templateSummary: "Vollständig befülltes Beispiel: Präzision, Bias mit Korrektur, Zusatzkomponenten.",
  },
  history: {
    trendTitle: "Verlauf der Berechnungen",
    trendSubtitle: "Lokale Komfortfunktion zum Vergleich von Berechnungsständen — kein Audit-Nachweis, nicht im Bericht.",
    notice:
      "Lokal gespeicherte Berechnungsstände dieses Projekts (max. 50). Die Werte stammen unverändert aus der Engine; es werden keine neuen Berechnungen aus dem Verlauf abgeleitet.",
    dashboardTitle: "Verlauf",
    dashboardSubtitle: "Letzte lokale Berechnungen dieses Projekts.",
    emptyTitle: "Noch kein Verlauf",
    emptyHint: "Nach einer erfolgreichen Berechnung erscheint hier der lokale Verlauf.",
    clear: "Verlauf löschen",
    removeEntry: "Eintrag löschen",
    openTrend: "Verlauf öffnen",
    latest: "Zuletzt",
    entryCount: (n: number) => (n === 1 ? "1 Eintrag" : `${n} Einträge`),
    expanded: "Erweiterte Unsicherheit",
    relative: "Relative Unsicherheit",
    colTime: "Zeitpunkt",
    colMeasured: "Messwert",
    colCombined: "u_c",
    colExpanded: "U",
    colRelative: "rel. U",
    colCoverage: "k",
    colWarnings: "Warn.",
    colProfileVersion: "Profil-Version",
    colActions: "Aktion",
  },
  analysis: {
    curve: {
      title: "u(c)-Kurve",
      subtitle: "Unsicherheit über einen Konzentrations-/Messbereich — berechnet von der Engine.",
      topDownBadge: "Top-down",
      topDownNotice:
        "Top-down-Auswertung über Stützstellen. Kein GUM/Monte-Carlo. Die Engine berechnet Kurve und Crossover; die UI visualisiert nur.",
      min: "Min",
      max: "Max",
      points: "Stützstellen",
      pointsHint: "2 – 1000",
      rangeInvalid: "Bereich ungültig: min < max und mindestens 2 Stützstellen.",
      calculate: "Kurve berechnen",
      calculating: "Berechnet …",
      emptyTitle: "Noch keine Kurve",
      emptyHint: "Bereich wählen und „Kurve berechnen“, um die u(c)-Kurve der Engine anzuzeigen.",
      showChart: "Diagramm",
      showTable: "Tabelle",
      viewToggle: "Ansicht wechseln",
      profileLine: (profileId: string, version: string) => `Profil: ${profileId} · Version ${version}`,
      axisX: "Konzentration",
      axisAbsolute: "Erweiterte Unsicherheit",
      axisRelative: "Relative Unsicherheit",
      combined: "Kombinierte Standardunsicherheit",
      functionTitle: "Funktionsansatz",
      functionDescription:
        "Aus der Engine-Kurve abgeleitete Anzeige der absoluten und relativen Messunsicherheitsfunktion.",
      absoluteFunction: "Absolute Funktion",
      relativeFunction: "Relative Funktion",
      functionVariable: (unit: string) => `c in ${unit}`,
      functionConstantBadge: "konstant im Bereich",
      functionPointsBadge: "über Stützstellen",
      crossoverShort: "Crossover",
      crossoverTitle: "Crossover-Punkt",
      crossoverDetail: (x: string, unit: string, abs: string, rel: string) =>
        `bei ${x} ${unit} — absolut ${abs} ${unit}, relativ ${rel} %`,
      crossoverNone:
        "Kein fachlich eindeutiger Crossover-Punkt im gewählten Bereich bestimmbar (kein Umschaltpunkt konfiguriert oder außerhalb des Bereichs).",
    },
  },
  tokens: {
    Passed: "Bestanden",
    Failed: "Fehlgeschlagen",
    Invalid: "Ungültig",
    Warning: "Warnung",
    Error: "Fehler",
    Info: "Info",
    Success: "Erfolg",
    Replicates: "Einzelwerte",
    PooledGroups: "Gepoolte Gruppen",
    Ranges: "Spannweiten",
    None: "Keine Biasdaten",
    SingleReference: "Einzelreferenz",
    MultipleReferences: "Mehrere Referenzen",
    Recovery: "Wiederfindung",
    ExternalQualityControl: "Externe Qualitätskontrolle",
    NoCorrection: "Keine Korrektur",
    CorrectedResult: "Korrigiertes Ergebnis",
    MethodCorrection: "Methodenkorrektur",
    dummy: "Dummy",
    reference: "Referenz",
    "hand-calculated": "Handgerechnet",
  } as Record<string, string>,
  sidecar: {
    startFailed: "Engine-Sidecar konnte nicht gestartet werden",
    port: "Port",
    engine: "Engine",
    formulas: "Formeln",
  },
  charts: {
    budgetTitle: "Unsicherheitsbudget",
    budgetSubtitle: "Beiträge und Prozentanteile aus der Engine — keine UI-Berechnung.",
    budgetEmpty: "Budget erscheint nach der Berechnung.",
    budgetSummary: "Budget-Zusammenfassung",
    budgetComponent: "Komponente",
    budgetPercent: "Anteil",
    standardUncertainty: "Standardunsicherheit",
    varianceContribution: "Varianzbeitrag",
    varianceShare: "Varianzanteil",
    absoluteContribution: "Absoluter Beitrag",
    varianceShareHelp:
      "Varianzanteil = Beitrag dieser Komponente zur Gesamtvarianz (uᵢ² ÷ uc²). Er beschreibt den Einfluss, nicht den Betrag der Komponente.",
    sharesSumHelp:
      "Warum ergeben die Anteile 100 %? Die Anteile teilen die Gesamtvarianz vollständig auf — jede Komponente erhält ihren Varianzanteil, in Summe ergibt das die gesamte Varianz.",
    combinedSmallerHelp:
      "Warum ist die Gesamtunsicherheit trotzdem kleiner? Unsicherheiten addieren sich quadratisch (uc = √Σuᵢ²), nicht linear. Deshalb ist uc kleiner als die Summe der Einzelbeiträge.",
    budgetShareNote:
      "Hinweis: Budgetanteile sind keine Unsicherheiten, sondern Varianzanteile — sie beschreiben den Einfluss jeder Komponente auf die Gesamtvarianz, nicht ihren Betrag.",
    topContribution: "Top-Komponente",
    contributionCount: "Beiträge",
    dominantContribution: (label: string, percent: string) =>
      `Dominierende Quelle: ${label} (${percent} %)`,
    dominantWarning: "Ein einzelner Beitrag liegt über 50 %.",
    topFive: "Top-5-Komponenten",
    budgetCategories: {
      precision: "Präzision",
      bias: "Bias",
      additional: "Zusatz",
    } as Record<string, string>,
    precision: "Präzision",
    bias: "Bias",
    biasResidual: "Bias (Restanteil)",
    combined: "Kombiniert",
    expanded: "Erweitert",
    additionalPrefix: "Zusatz",
    valueTable: "Werte als Tabelle",
    warningDistributionTitle: "Warnungen nach Kategorie",
    validationOverviewTitle: "Validierungsübersicht",
    validationMatrixTitle: "Suite-×-Fall-Matrix",
    validationSummaryTitle: "Validierungs-Kennzahlen",
    validationToleranceTitle: "Toleranzansicht",
    validationHotspotsTitle: "Fehlerschwerpunkte",
    validationNavigationTitle: "Fehlernavigation",
    passRate: "Erfolgsquote",
    failedCount: "Fail-Anzahl",
    invalidCount: "Invalid-Anzahl",
    noData: "Keine Daten vorhanden.",
    validationMatrixSearch: "Suiten, Fälle, Metriken suchen",
    validationStatusFilter: "Statusfilter",
    validationFilterAll: "Alle",
    validationFilterFailedInvalid: "Failed/Invalid",
    validationMatrixShowing: (
      visibleSuites: number,
      totalSuites: number,
      visibleCases: number,
      totalCases: number,
    ) =>
      `Anzeige: ${visibleSuites} von ${totalSuites} Suiten, ${visibleCases} von ${totalCases} Fällen`,
    validationSuiteWindow: "Suiten",
    validationCaseWindow: "Fälle",
    validationMatrixNoMatches: "Keine Treffer im aktuellen Filter.",
    validationNoFailures: "Keine Fehler oder Abweichungen vorhanden.",
    validationFirstFaultySuite: "Erste fehlerhafte Suite",
    validationFirstFaultyMetric: "Erste fehlerhafte Metrik",
    validationPreviousError: "Vorheriger Fehler",
    validationNextError: "Nächster Fehler",
    validationErrorCount: (count: number) => `${count} Fehleranker gefunden.`,
    validationActiveError: (index: number, total: number, label: string) =>
      `Fehler ${index} von ${total}: ${label}`,
    validationTopErrors: "Häufigste Fehler",
    validationTopFailedMetrics: "Häufigste fehlgeschlagene Metriken",
    validationNoFailedMetrics: "Keine fehlgeschlagenen Metriken.",
    validationFrequencyBySuite: "Häufigkeit pro Suite",
    validationFrequencyByCategory: "Häufigkeit pro Kategorie",
    validationFailureCategories: {
      "suite-status": "Suite-Status",
      "case-status": "Fall-Status",
      "failed-metric": "Fehlgeschlagene Metrik",
      "invalid-reason": "Invalid-Grund",
      schema: "Schema",
      warning: "Warncodes",
    } as Record<string, string>,
  },
};

/** Strukturtyp des Katalogs — erzwingt Schlüsselparität in messages.en.ts. */
export type Messages = typeof de;
