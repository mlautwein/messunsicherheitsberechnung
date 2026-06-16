/**
 * Englischer Nachrichtenkatalog. Schlüsselparität zu `messages.de.ts` wird
 * durch das `Messages`-Typalias zur Compile-Zeit erzwungen — ein fehlender
 * Schlüssel ist ein Build-Fehler (docs/17 §5.3 „fehlende Keys erkennen").
 *
 * Engine-Strings (Warnungstexte, Trace, Explain, Berichte) werden NIE
 * übersetzt — sie erscheinen verbatim (docs/15 §8.2).
 */
import type { Messages } from "./messages.de";

export const en: Messages = {
  appName: "Messunsicherheit",
  common: {
    save: "Save",
    cancel: "Cancel",
    next: "Next",
    back: "Back",
    close: "Close",
    open: "Open",
    browse: "Browse …",
    choose: "Choose …",
    chooseTarget: "Choose target …",
    retry: "Retry",
    loading: "Loading …",
    none: "None",
    dash: "—",
    yes: "Yes",
    no: "No",
    show: "Show",
    hide: "Hide",
    showInFolder: "Show in folder",
    expand: "Expand",
    collapse: "Collapse",
    optional: "optional",
    recommendation: "Recommendation",
  },
  prerequisite: {
    noProjectReason: "This step requires a project to be loaded or created first.",
    noResultTitle: "No result yet",
    noResultReason:
      "This area shows engine results — they are available only after a calculation.",
    noResultHint: "Run the calculation first.",
    toCalculation: "Go to calculation",
  },
  errorBoundary: {
    title: "Something went wrong",
    message:
      "This view failed to load. Reload the application to continue. Your last saved project data is preserved.",
    reload: "Reload",
  },
  nav: {
    dashboard: "Dashboard",
    projekt: "Project",
    praezision: "Precision",
    bias: "Bias / Reference",
    berechnung: "Calculation",
    rechenweg: "Calculation trace",
    validierung: "Validation",
    vergleich: "Comparison",
    export: "Export",
    einstellungen: "Settings",
  },
  navGroups: {
    workspace: "Workspace",
    projekt: "Project",
    auswertung: "Evaluation",
    ausgabe: "Output",
    system: "System",
  },
  shell: {
    noProject: "No project loaded",
    resultRailLabel: "Result overview",
    resultRailTitle: "Result",
    resultRailEmpty: "No result yet",
    resultRailHint: "The result appears after calculation.",
    resultRailCollapse: "Collapse result rail",
    resultRailExpand: "Expand result rail",
    resultRailClose: "Close result rail",
    resultRailResize: "Resize result rail (arrow keys, Home/End)",
    resultRailHeaderCollapse: "Collapse header rail control",
    resultRailHeaderExpand: "Expand header rail control",
    resultRailHeaderClose: "Close header rail control",
    warningsEmpty: "No warnings",
    warnings: "Warnings",
    engineConnected: "Engine connected",
    engineConnecting: "Connecting …",
    engineDisconnected: "Engine disconnected",
    unsavedChanges: "unsaved changes",
    themeLight: "Light theme",
    themeDark: "Dark theme",
    sidebarLabel: "Main navigation",
    sidebarCollapse: "Collapse navigation",
    sidebarExpand: "Expand navigation",
    skipToContent: "Skip to content",
    mainLabel: "Main content",
    statusBarLabel: "Status bar",
    warningHubLabel: "Warning details",
    headerControls: "Header",
    syntheticBadge: "Synthetic data",
    statusBar: {
      profile: "Profile",
      language: "Language",
      source: "Data source",
      sourceDemo: "Demo",
      sourceReal: "Real",
      calculated: "Calculated",
      validated: "Validated",
    },
  },
  methodKind: {
    title: "Active uncertainty approach",
    label: "Method",
    aria: (kind: string) => `Uncertainty method ${kind}`,
    values: {
      TopDown: "Top-down",
      GumGuf: "GUM GUF",
      GumMonteCarlo: "GUM Monte Carlo",
      Hybrid: "Hybrid",
    },
  },
  stepStatus: {
    complete: "complete",
    incomplete: "open",
    "optional-empty": "optional, empty",
    "not-required": "not required",
    stale: "outdated",
  },
  steps: {
    stammdaten: "Master data",
    praezision: "Precision data",
    bias: "Bias / reference data",
    zusatzkomponenten: "Additional components",
    berechnung: "Calculation",
    validierung: "Validation",
    export: "Export",
  },
  nextStep: {
    title: "Next step",
    allDone: "All steps complete.",
    goTo: (step: string) => `Continue with: ${step}`,
    stammdaten: "Complete the master data",
    praezision: "Enter precision data",
    bias: "Enter bias/reference data",
    zusatzkomponenten: "Review additional components",
    berechnung: "Run the calculation",
    berechnungStale: "Update the calculation (inputs changed)",
    validierung: "Run validation (optional)",
    export: "Export the report",
  },
  dashboard: {
    title: "Dashboard",
    subtitle: "Central workspace for status, recommendations and next actions.",
    engineStatus: "Engine status",
    loadedProject: "Loaded project",
    projectStatusSection: "Project status",
    progress: "Progress",
    progressHint: (percent: number) => `${percent}% complete`,
    lastCalculation: "Last calculation",
    lastValidation: "Last validation",
    lastExport: "Last export",
    warningsCount: "Warning count",
    errorsCount: "Errors",
    missingStepsCount: "Missing steps",
    staleHint: "Inputs changed — result outdated",
    checklistTitle: "Project checklist",
    profileLabel: "Profile",
    welcomeTitle: "Welcome to Messunsicherheit",
    welcomeBody:
      "This application calculates and documents measurement uncertainty according to ISO 11352 / Nordtest TR 537 — from precision, bias and additional data, fully traceable down to the calculation trace.",
    openDemo: "Open demo",
    openDemoHint: "Synthetic example project showing every feature",
    newProject: "New project",
    newProjectHint: "Guided by the project wizard",
    loadProject: "Load project",
    loadProjectHint: "Open an existing project file",
    budgetTitle: "Uncertainty budget",
    warningsByCategory: "Warnings by category",
    projectHealth: "Project health",
    healthSummary: "Health summary",
    budgetSection: "Uncertainty budget",
    qualityIndicators: "Quality indicators",
    quickActions: "Quick actions",
    recommendations: "Recommended actions",
    recommendationsEmpty: "No open recommendations.",
    priority: (n: number) => `Priority ${n}`,
    projectOverview: "Project overview",
    projectStatus: "Project status",
    validationStatus: "Validation",
    exportStatus: "Export status",
    statusReady: "ready",
    statusMissingProject: "no project",
    statusOpen: "open",
    statusStale: "recalculate",
    validationNotRun: "not run",
    exportDone: "done",
    exportOpen: "open",
    calculateNow: "Calculate",
    openExport: "Export",
    openTrace: "Open trace",
    openValidation: "Open validation",
    validateProject: "Validate",
    topComponents: "Top components",
    noMissingSteps: "No missing steps.",
    noErrors: "No errors.",
    missingProjectStep: "Load or create a project",
    engineUnavailable: "Engine unavailable",
    calculationFailed: "Calculation failed",
    warningSummary: (count: number) =>
      count === 1 ? "1 warning in the latest result." : `${count} warnings in the latest result.`,
    errorSummary: (count: number) => (count === 1 ? "1 active error." : `${count} active errors.`),
    recommendationDemoTitle: "Open demo",
    recommendationDemoDetail: "Load the synthetic example project and try the full workflow.",
    recommendationNewProjectTitle: "Create new project",
    recommendationNewProjectDetail: "Use the wizard to create a structured project draft.",
    recommendationLoadProjectTitle: "Load project",
    recommendationLoadProjectDetail: "Open an existing project file and continue working.",
    recommendationEngineTitle: "Check engine connection",
    recommendationEngineDetail: "Calculation, validation and export are unavailable without the engine.",
    recommendationNextStepDetail: "This step blocks the next reliable project state.",
    recommendationWarningsTitle: "Review warnings",
    recommendationWarningsDetail: (count: number) =>
      count === 1
        ? "The latest calculation contains one warning."
        : `The latest calculation contains ${count} warnings.`,
    recommendationDominantTitle: "Review dominant budget component",
    recommendationDominantDetail: (label: string, percent: string) =>
      `${label} contributes ${percent}% to the budget.`,
    recommendationValidationTitle: "Run validation",
    recommendationValidationDetail: "Validation documents whether the project and reference cases pass.",
    recommendationExportTitle: "Export report",
    recommendationExportDetail: "The audit report captures result, warnings and calculation trace.",
    recommendationOpen: "Open",
    recommendationStart: "Start",
    replaceWithDemoConfirm:
      "The current project has unsaved changes. Open the demo anyway and replace the draft?",
  },
  recent: {
    title: "Recently opened projects",
    description: "Quick access to recently loaded or saved projects.",
    empty: "No recently opened projects yet.",
    missing: "File not found",
    openProject: (name: string) => `Open project ${name}`,
    removeFromList: (name: string) => `Remove from list ${name}`,
    noAnalyte: "No analyte/matrix information",
    hideError: "Hide error",
    loadingProject: "Loading project …",
    statusMissing: "Missing",
    statusSaved: "Saved",
    statusOpened: "Opened",
    timeUnknown: "Time unknown",
  },
  project: {
    title: "Project",
    subtitle: "Load, save and maintain master data.",
    load: "Load project",
    loadAction: "Load",
    loading: "Loading …",
    pathPlaceholder: "/path/to/project.json",
    loaded: "Loaded project",
    saveTitle: "Save project",
    saveAction: "Save",
    saving: "Saving …",
    saved: (bytes: number) => `Saved: ${bytes} bytes`,
    name: "Name",
    profile: "Profile",
    method: "Method",
    parameter: "Parameter",
    unit: "Unit",
    pathLabel: "Project path",
    savePathLabel: "Save path",
  },
  workspace: {
    title: "Workspace",
    subtitle: "Project lifecycle and current status.",
    noProjectTitle: "No project open",
    noProjectHint:
      "Create a new project, open an existing one, or start with the demo project.",
    loadedLabel: "Active project",
    status: {
      none: "No project",
      new: "New",
      modified: "Modified",
      saved: "Saved",
      demo: "Demo",
    },
    actions: {
      new: "New project",
      open: "Open project",
      demo: "Open demo",
      save: "Save",
      saveAs: "Save as",
      close: "Close project",
    },
    unsavedConfirm:
      "There are unsaved changes. Continue anyway? Unsaved changes will be lost.",
  },
  wizard: {
    title: "New project",
    subtitle: "Guided in six steps to a project draft.",
    step: (n: number) => `Step ${n}`,
    progressLabel: "Wizard progress",
    templateTitle: "Project template",
    templateHint: "The template only defines structure and modes; results come from the engine.",
    stepNames: {
      info: "Project information",
      precisionMode: "Precision mode",
      biasMode: "Bias mode",
      data: "Enter data",
      summary: "Summary",
      calculation: "Calculation",
    },
    missingFieldsTitle: "Structural required fields missing",
    precisionModeTitle: "Choose precision mode",
    precisionModeLabel: "Precision mode in the wizard",
    biasModeTitle: "Choose bias mode",
    biasModeLabel: "Bias mode in the wizard",
    finishTitle: "Switch to the calculation page",
    finishHint: "The project lives in the local draft. The next action does not start a calculation yet.",
    finishAction: "Switch to the calculation page",
    summaryTitle: "Summary",
    summaryDescription: "Description",
    summaryMethod: "Method",
    summaryAnalyte: "Analyte",
    summaryMatrix: "Matrix",
    summaryPrecisionMode: "Precision mode",
    summaryPrecisionCount: "Precision values n",
    summaryBiasMode: "Bias mode",
    summaryReferenceCount: "Reference values n",
  },
  fields: {
    name: "Project name",
    parameter: "Analyte",
    matrix: "Matrix",
    unit: "Unit",
    methodName: "Method",
    profileId: "Profile ID",
  },
  precision: {
    title: "Precision",
    subtitle: "Repeatability/laboratory precision as the data basis.",
  },
  bias: {
    title: "Bias / Reference",
    subtitle: "References/CRM, correction mode, additional components.",
  },
  components: {
    title: "Additional components",
  },
  editors: {
    addRow: "Add row",
    emptyRows: "No rows yet.",
    actionColumn: "Action",
    deleteRow: (n: number) => `Delete row ${n}`,
    pasteHint:
      "Pasting from Excel/CSV is possible. The UI only stores input values and does not compute any figures.",
    structuralNotesTitle: "Structural notes",
    unit: "Unit",
    name: "Name",
    precision: {
      title: "Precision data",
      count: (n: number) => `n = ${n}`,
      unitAria: "Precision unit",
      coversProcess: "Covers the whole analytical process",
      modeLabel: "Precision mode",
      replicatesTitle: "Replicates",
      addReplicate: "Add replicate",
      valueHeader: "Value",
      replicateAria: (n: number) => `Replicate ${n}`,
      groupsTitle: "Pooled groups",
      addGroup: "Add group",
      groupHeader: "Group",
      valuesHeader: "Values",
      groupAria: (n: number) => `Precision group ${n}`,
      groupValuesAria: (n: number) => `Precision group ${n} values`,
      rangesTitle: "Ranges",
      addRange: "Add range",
      rangeHeader: "Range",
      rangeNameAria: (n: number) => `Range ${n} name`,
      rangeAria: (n: number) => `Range ${n}`,
      rangeCountAria: (n: number) => `Range ${n} n`,
      noteNoReplicates: "No replicates entered.",
      noteGroupsUnnamed: "Groups without a name are structurally incomplete.",
      noteRangesPositive: "Ranges need a positive count n.",
    },
    bias: {
      title: "Bias/reference data",
      count: (n: number) => `n observed values = ${n}`,
      modeLabel: "Bias data mode",
      unitAria: "Bias unit",
      correctionMode: "Correction mode",
      noneActive: "No bias/reference data active. No reference values are derived in the frontend.",
      referencesTitle: "Reference measurements",
      addReference: "Add reference",
      referenceHeader: "Reference",
      observedHeader: "observed values",
      referenceValueHeader: "Reference value",
      referenceNameAria: (n: number) => `Reference ${n} name`,
      observedAria: (n: number) => `Reference ${n} observed values`,
      referenceValueAria: (n: number) => `Reference ${n} reference value`,
      uRefAria: (n: number) => `Reference ${n} u_ref`,
      unitAriaRow: (n: number) => `Reference ${n} unit`,
      noteSingleOne: "SingleReference should structurally contain exactly one reference.",
      noteRequired: "Reference measurements are required for the selected mode.",
      noteUnnamed: "References without a name are structurally incomplete.",
      noteNoObserved: "References without observed values are structurally incomplete.",
    },
    components: {
      title: "Additional components",
      count: (n: number) => `${n} components`,
      tableTitle: "Components",
      addComponent: "Add component",
      empty: "No additional components yet.",
      suHeader: "Standard uncertainty",
      distributionHeader: "Distribution",
      sourceHeader: "Source",
      nameAria: (n: number) => `Additional component ${n} name`,
      suAria: (n: number) => `Additional component ${n} standard uncertainty`,
      unitAria: (n: number) => `Additional component ${n} unit`,
      distributionAria: (n: number) => `Additional component ${n} distribution`,
      sourceAria: (n: number) => `Additional component ${n} source`,
      noteUnnamed: "Additional components without a name are structurally incomplete.",
      noteNumeric: "Standard uncertainties must be numeric.",
    },
    metadata: {
      title: "Project master data",
      hint: "Structured project data for the engine. Technical results only exist after the calculation.",
      author: "Author",
      remarks: "Remarks",
    },
  },
  calculation: {
    title: "Calculation",
    subtitle: "Run the calculation through the engine.",
    notCalculated: "Not calculated yet",
    notCalculatedHint:
      "The input data lives in the local project draft. Results only exist after an engine calculation.",
    noticeHint: "Inputs are stored locally. The calculation only runs through the engine.",
    calculate: "Calculate",
    recalculate: "Update calculation",
    calculating: "Calculating …",
    resultReceived: (profile: string) => `Result received (profile: ${profile}).`,
    showTrace: "Show calculation trace",
    noProjectTitle: "No project loaded",
    noProjectHint: "Load a project on the project page first.",
    toProject: "To the project page",
    combined: "Combined standard uncertainty",
    expanded: "Expanded uncertainty",
    relative: "Relative uncertainty",
    coverage: (k: string) => `k = ${k}`,
  },
  trace: {
    title: "Calculation trace",
    subtitle: "Step-by-step trace, verbatim from the engine.",
    emptyTitle: "No calculation trace available",
    emptyHint: "The calculation trace appears after a calculation.",
    formulaId: "Formula ID",
    source: "Source",
    rounding: "Rounding",
    inputs: "Inputs",
    intermediates: "Intermediate results",
    result: "Result",
    textTrace: "Text trace",
    flowTitle: "TraceFlow",
    flowDescription:
      "DAG structure from the existing trace data. The view does not create new calculation values.",
    flowAriaLabel: "Interactive TraceFlow graph",
    flowZoomIn: "Zoom TraceFlow in",
    flowZoomOut: "Zoom TraceFlow out",
    flowFit: "Fit TraceFlow",
    flowFallback: "Fallback list",
    flowKinds: {
      input: "Input",
      formula: "Formula",
      intermediate: "Intermediate value",
      result: "Result",
    },
  },
  validation: {
    title: "Validation",
    subtitle: "Run inline and reference validation through the engine.",
    referenceDir: "Reference directory (optional)",
    referenceDirHint: "Without a directory only the inline validation of the loaded project runs.",
    run: "Run validation",
    running: "Validating …",
    overall: "Overall status",
    overviewTitle: "Suite overview",
    suites: "Suites",
    cases: "Cases",
    inlineTitle: "Inline validation",
    referenceTitle: "Reference validation",
    emptyRunTitle: "No validation yet",
    emptyRunHint: "Run the validation to see results.",
    casesCount: (n: number) => `${n} cases`,
    schemaErrors: "Schema errors",
    reportIdLine: (id: string, generatedAt: string) => `Report ID: ${id} · generated ${generatedAt}`,
    missingWarnings: "Missing warnings",
    finalResults: "Final results (expected/actual)",
    intermediateResults: "Intermediate results (expected/actual)",
    metrics: "Metrics (expected/actual)",
    colName: "Name",
    colExpected: "Expected",
    colActual: "Actual",
    colUnit: "Unit",
    colStatus: "Status",
    noReferenceDirTitle: "No reference folder selected",
    noReferenceDirHint: "Without a reference folder only the inline validation of the loaded project runs.",
    notRunTitle: "Reference validation not run",
    notRunHint: "Start the validation to see results from the selected reference folder.",
    directory: "Directory",
  },
  export: {
    title: "Export",
    subtitle: "Audit report as JSON / PDF / CSV — generated by the engine.",
    currentTitle: "Current project & result",
    exportTitle: "Export report",
    format: "Format",
    targetPath: "Target path",
    exportAction: "Export report",
    exporting: "Exporting …",
    written: "Report written.",
    path: "Path",
    size: "Size",
    bytes: "bytes",
    explanationLoading: "Loading calculation trace … (required for export)",
    blockPrefix: "Export not possible",
    blockExplainLoading: "Calculation trace is still loading.",
    blockExplainFailed: "Calculation trace could not be loaded. Please reload.",
    blockPathMissing: "Target path missing.",
    blockExportRunning: "Export already running.",
    explainReadyBadge: "Calculation trace available",
    explainReadyHint: "Export can generate the engine report.",
    explainLoadingBadge: "Loading calculation trace",
    explainLoadingHint: "Required for export.",
    explainFailedHint: "Calculation trace failed. Export stays disabled.",
    explainRetry: "Reload calculation trace",
    failureTimeout: "Timeout",
    failureDisconnected: "Engine disconnected",
    failureApi: "API error",
    failureGeneric: "Error",
    notPossibleTitle: "Export not possible",
    notPossibleReason:
      "The report is generated from the engine result — a project must be calculated first.",
    notPossibleHint: "Load and calculate a project first.",
    toCalculation: "To the calculation",
    prerequisitesTitle: "Prerequisites",
    prereqProject: "Project loaded",
    prereqResult: "Calculation available",
    prereqExplanation: "Calculation trace (explain) loaded",
    contentsTitle: "What does the report contain?",
    contentsBody:
      "The report is generated entirely by the engine and contains project master data, input data, the result (combined and expanded uncertainty), all warnings and the complete calculation trace. PDF is the readable audit report, JSON the machine-readable version, CSV a tabular summary.",
    preview: {
      title: "Preview",
      description:
        "See what the report contains before exporting. The content is generated entirely by the engine — nothing is rendered or serialized in the browser.",
      formatLabel: "Preview format",
      variantLabel: "Variant",
      variantFull: "Full",
      variantTechnical: "Technical",
      variantManagement: "Management",
      load: "Load preview",
      reload: "Refresh preview",
      loading: "Loading preview …",
      emptyTitle: "No preview yet",
      emptyHint: "Choose a format and variant, then load the preview.",
      structuredTitle: "Structured preview",
      rawJsonTitle: "JSON (machine-readable)",
      rawCsvTitle: "CSV table",
      csvAsText: "Show as text",
      csvAsTable: "Show as table",
      pdfNoticeTitle: "PDF document",
      pdfNotice:
        "The engine produces the PDF on export. The structured preview above shows the same content; the binary document is not generated in the browser.",
      metaFormat: "Format",
      metaVariant: "Variant",
      metaSize: "Size",
      metaType: "Content type",
      sectionEmpty: "No entries.",
    },
  },
  scenario: {
    title: "Scenario Comparison",
    subtitle: "Calculate a base project and UI scenario side by side.",
    auditNotice: "Analysis view – not part of the audit trail",
    create: "Duplicate current project",
    calculateBoth: "Calculate both variants",
    base: "Base project",
    scenario: "Scenario",
    editTitle: "Edit scenario",
    scenarioName: "Scenario name",
    measuredValue: "Measured value",
    firstAdditional: "First additional component",
    addComponent: "Add scenario component",
    noProjectTitle: "No project loaded",
    noProjectHint: "Load or create a project before creating a scenario.",
    noScenario: "No scenario created yet.",
    resultValue: "Result value",
    combined: "Combined uncertainty",
    expanded: "Expanded uncertainty",
    relative: "Relative uncertainty",
    displayDifference: "Display difference",
    metric: "Metric",
    budgetStructure: "Budget structure",
  },
  settings: {
    title: "Settings",
    subtitle: "Display and engine connection.",
    appearance: "Appearance",
    theme: "Theme",
    themeLight: "Light",
    themeDark: "Dark",
    language: "Language",
    languageHint: "(interface only)",
    locale: "Display locale",
    localeHint: "(display only)",
    density: "Density",
    densityComfortable: "Comfortable",
    densityCompact: "Compact",
    roundingTitle: "Rounding",
    roundingMode: "Rounding mode",
    roundingAuto: "Automatic (GUM)",
    roundingManual: "Manual",
    roundingAutoHint:
      "Uses the engine's GUM-conformant rounding (uncertainty first, value to the same place).",
    roundingManualHint:
      "Fixed number of decimal places for display. Changes only presentation, not the calculation.",
    roundingDecimals: "Decimal places",
    showDemoData: "Show demo data",
    showDemoDataHint: "Re-enables the synthetic demo project on the start screen.",
    engine: "Engine",
    enginePort: "Engine port",
    enginePortHint: "0 picks a free port automatically; 5217 remains available for dev/tests.",
    persistenceErrorDismiss: "Dismiss persistence error",
    formulaProfilePath: "Formula profile path",
    formulaProfilePlaceholder: "Default: bundled data/formulas",
    fileDialogs: "File dialogs",
    defaultProjectDir: "Default project folder",
    defaultProjectDirPlaceholder: "Optional start folder for project files",
    defaultExportDir: "Default export folder",
    defaultExportDirPlaceholder: "Optional start folder for report exports",
    referenceDir: "Reference directory (optional)",
    referenceDirPlaceholder: "e.g. samples/reference-validation",
    diagnostics: "Diagnostics",
    activeProfile: "Active profile",
    activeProfileHint: "Loaded from the engine endpoint profiles:describe.",
    activeProfileUnavailable:
      "Profile metadata unavailable (engine endpoint missing); static help texts remain active.",
    profileVersion: "Version",
    profileMethodKind: "Method",
    profilePrecisionModes: "Precision modes",
    profileBiasModes: "Bias modes",
    profileCorrectionModes: "Correction modes",
    profileFormulaCount: "Documented formulas",
  },
  errors: {
    unknown: "Unknown error.",
    recommendations: {
      "project.not_found": {
        message: "Project file was not found.",
        recommendation:
          "The file was moved or deleted. Check the “Recently opened” list or browse for the file again.",
        actionLabel: "To the project page",
      },
      "export_dir.invalid": {
        message: "Target directory for the export is invalid.",
        recommendation: "The target folder does not exist. Pick another folder via “Choose target …”.",
      },
      "request.invalid_json": {
        message: "Request invalid (malformed JSON or required field).",
        recommendation: "Check the inputs — a number or required field is probably invalid.",
      },
      "project.invalid": {
        message: "Project is structurally unusable.",
        recommendation: "Check the project file or create a new project with the wizard.",
        actionLabel: "To the project page",
      },
      "calculation.failed": {
        message: "Calculation failed.",
        recommendation:
          "The input data is not sufficient for the selected profile. Check the open steps in the project checklist.",
        actionLabel: "To the dashboard",
      },
      "profile.unknown": {
        message: "Calculation profile unknown.",
        recommendation: "Check the formula profile path in the settings.",
        actionLabel: "To the settings",
      },
      "validation.failed": {
        message: "Validation reports an error.",
        recommendation: "Check the details in the validation report.",
      },
      "export.unknown_format": {
        message: "Unknown report format.",
        recommendation: "Choose PDF, JSON or CSV.",
      },
      "reference_dir.invalid": {
        message: "Reference directory invalid.",
        recommendation: "Check the directory in the settings or leave it empty.",
        actionLabel: "To the settings",
      },
      "method.unknown": {
        message: "Unknown endpoint.",
        recommendation: "Engine and UI versions do not match — restart the app.",
      },
      "io.error": {
        message: "Input/output error.",
        recommendation: "Check permissions and free disk space of the target folder.",
      },
      "engine.internal": {
        message: "Internal engine error.",
        recommendation: "Retry the action; if the error persists, restart the app.",
      },
      "engine.unreachable": {
        message: "Engine not reachable.",
        recommendation:
          "The connection is restored automatically. If the error persists, restart the app and check the engine port in the settings.",
        actionLabel: "To the settings",
      },
      "engine.timeout": {
        message: "Engine timed out.",
        recommendation: "Run the action again. Large data sets can take longer.",
      },
      "engine.version_mismatch": {
        message: "Engine contract version does not match (expected 1.0).",
        recommendation: "Update the app installation — UI and engine come from different versions.",
      },
    },
  },
  warnings: {
    title: "Warnings",
    none: "No warnings",
    categories: {
      precision: "Precision",
      bias: "Bias / Reference",
      validation: "Validation",
      engine: "Engine",
      other: "Other",
    },
    recommendations: {
      "precision.too-few-values":
        "Open the precision page and enter more matching replicates, group values or ranges. If fewer data are all that is technically available, document the rationale in the report.",
      "precision.invalid-data":
        "Check precision mode and table structure: Replicates need individual values, PooledGroups need group values, Ranges need positive ranges and n.",
      "precision.range-factor-missing":
        "Check Ranges: the profile must contain a d2 factor for the entered replicate count n. Choose another n or update the profile through a technical review.",
      "precision.unit-mismatch":
        "Align the unit on the project and precision pages or convert the data before entering them; the UI does not convert units.",
      "bias.no-data":
        "Check the bias page: if trueness data are technically available, choose the matching mode and enter references; otherwise document None deliberately.",
      "bias.too-few-values":
        "Enter more observed values for the references or document why fewer bias data are still acceptable.",
      "bias.invalid-data":
        "Check reference rows: reference value, u_ref, unit and observed values must be complete and numerically plausible.",
      "bias.unit-mismatch":
        "Align the unit of bias data and result. Reference and result values must be converted to the same unit before entry.",
      "bias.reference-unit-mismatch":
        "Align the unit of the affected reference row with the result unit or convert the reference data outside the UI.",
      "profile.unknown":
        "Open Settings and check the formula profile path as well as the profile ID in the master data.",
      "validation.failed":
        "Open Validation and inspect Failed/Invalid details, tolerances and expected warning codes.",
      "reference_dir.invalid":
        "Check the reference directory in Settings or Validation; leave it empty for inline validation only.",
    },
    prefixRecommendations: {
      precision: "Check precision data for mode, count, unit and data source.",
      bias: "Check bias/reference data for mode, reference value, u_ref, observed values and unit.",
      validation: "Open the validation report and review the affected suite/case details.",
      profile: "Compare profile ID, formula profile path and app/engine version.",
      reference: "Check reference data source, reference directory and referenced files.",
    },
  },
  help: {
    whatToEnter: "What do I enter here?",
    projectMetadata: {
      title: "Project master data",
      body: {
        intro:
          "Master data describe what the uncertainty evaluation applies to. They drive documentation and data assignment, but they do not calculate results in the frontend.",
        sections: [
          {
            title: "Data source",
            items: [
              "Project name, analyte, matrix, unit and method usually come from method validation, SOP, LIMS or the test order.",
              "The profile ID points to the technically approved formula profile, for example the bundled ISO 11352 profile.",
              "Author, description and remarks support traceability in the audit report.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not switch units casually: master data, precision, bias and result should use the same unit.",
              "Enter analyte and matrix precisely enough to assign reference and validation data unambiguously.",
              "Do not use the profile ID as a free-text description; unknown profiles are reported by the engine.",
            ],
          },
        ],
      },
    },
    precision: {
      title: "What do I enter here?",
      body: {
        intro:
          "Precision data describe the spread of the measurement method under conditions that apply to routine results. The UI only collects values; the engine evaluates them and emits warnings.",
        sections: [
          {
            title: "Decision guide",
            items: [
              "Replicates: individual measured values are available and belong to one shared material or level.",
              "PooledGroups: several runs, days, levels or control materials should jointly form the precision basis.",
              "Ranges: only ranges from duplicate or replicate determinations are documented.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not enter means instead of individual values in Replicates.",
              "Only use data covering the whole analytical process when that checkbox is selected.",
              "Do not mix units; the UI performs no automatic conversion.",
            ],
          },
        ],
      },
      modes: {
        Replicates: {
          title: "When Replicates?",
          body: {
            intro:
              "Use Replicates when individual repeat measurements are available and the engine should derive the precision spread from them.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Validation run, initial control chart data, PT preparation or routine QC under comparable conditions.",
                  "Individual values in the result unit, not already rounded summary statistics.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not copy data from different units or matrices into the same list.",
                  "Do not silently delete obvious outliers; document any technical outlier treatment outside the UI.",
                ],
              },
            ],
          },
        },
        PooledGroups: {
          title: "When PooledGroups?",
          body: {
            intro:
              "Use PooledGroups when precision data are available in technically distinct groups that should be evaluated together.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Day, batch, concentration or control-material groups from validation or long-term QC.",
                  "The individual values for each group; group names should identify the source clearly.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not enter an already pooled standard deviation as an individual value.",
                  "Do not mix groups when matrix, unit or working range are not technically comparable.",
                ],
              },
            ],
          },
        },
        Ranges: {
          title: "When Ranges?",
          body: {
            intro:
              "Use Ranges when only ranges from duplicate or replicate determinations are documented.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Duplicate determinations from routine QC, method validation or historical range lists.",
                  "Per row, enter the observed range and the number of replicates n.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not copy individual values into the range field; the intended value is max minus min of the run.",
                  "Only use n values for which the profile contains a d2 factor; otherwise the engine warning remains visible.",
                ],
              },
            ],
          },
        },
      },
    },
    bias: {
      title: "What do I enter here?",
      body: {
        intro:
          "Bias/reference data describe trueness of the method against a reference value. The UI collects reference value, reference uncertainty and observed measurements; the engine calculates and warns.",
        sections: [
          {
            title: "Decision guide",
            items: [
              "None: no technically reliable bias data are available or bias is deliberately not included.",
              "SingleReference: one CRM, one reference material or one representative level is available.",
              "MultipleReferences: several reference levels cover the working range.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Enter reference value and observed values in the same unit.",
              "Enter reference uncertainty as a standard uncertainty, not as an expanded uncertainty unless converted first.",
              "Do not let UI hints reinterpret engine warnings; the original engine text remains authoritative.",
            ],
          },
        ],
      },
      modes: {
        None: {
          title: "Bias None",
          body: {
            intro:
              "None means that no bias/trueness data are sent to the engine for the current project state.",
            sections: [
              {
                title: "When to use it",
                items: [
                  "There is no reliable reference source for the matrix, analyte or working range.",
                  "The evaluation should initially document precision and additional components only.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not choose None only because reference data are inconvenient to prepare.",
                  "Check the report for any engine warning about the missing bias component.",
                ],
              },
            ],
          },
        },
        SingleReference: {
          title: "When SingleReference?",
          body: {
            intro:
              "SingleReference fits when one technically representative reference value with observed measurements is available.",
            sections: [
              {
                title: "Data source",
                items: [
                  "CRM certificate, reference material, control sample or validation level with a known target value.",
                  "Observed values from the in-house method plus standard uncertainty of the reference value.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not merge several levels into one reference row.",
                  "For corrected results, set and document the correction mode deliberately.",
                ],
              },
            ],
          },
        },
        MultipleReferences: {
          title: "When MultipleReferences?",
          body: {
            intro:
              "MultipleReferences is useful when several reference levels cover the relevant measurement range.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Multiple CRM levels, spike levels, proficiency-test levels or control materials.",
                  "Each level has its own reference value, reference uncertainty, unit and observed values.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not pool levels with strongly different matrices without a technical rationale.",
                  "Do not leave references without observed values; they are structurally incomplete.",
                ],
              },
            ],
          },
        },
        Recovery: {
          title: "When Recovery?",
          body: {
            intro:
              "Recovery represents spike or recovery experiments where a known addition is compared with the measured result.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Spike experiments from validation, matrix spikes or recovery checks.",
                  "The reference value is the expected or added value; observed values are the measured results.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not mix percent recovery values with absolute result values.",
                  "Document blank or matrix corrections consistently outside the UI.",
                ],
              },
            ],
          },
        },
        ExternalQualityControl: {
          title: "Bias ExternalQualityControl",
          body: {
            intro:
              "ExternalQualityControl fits when external QC, proficiency tests or interlaboratory comparisons are used as trueness sources.",
            sections: [
              {
                title: "Data source",
                items: [
                  "Proficiency-test reports, external control samples or provider target values with documented uncertainty.",
                  "For each round or level, enter the in-house results and the external reference value.",
                ],
              },
              {
                title: "Avoid common mistakes",
                items: [
                  "Do not enter z-scores or assessments as measured values; result values are needed.",
                  "Flag external target values without uncertainty technically and check the engine warnings.",
                ],
              },
            ],
          },
        },
      },
      correctionMode: {
        title: "When correction?",
        body: {
          intro:
            "The correction mode documents whether an observed bias is applied to the reported result. The UI only sets the mode; the engine calculates the consequences.",
          sections: [
            {
              title: "Decision guide",
              items: [
                "NoCorrection: the result remains uncorrected; bias is included as an uncertainty contribution.",
                "CorrectedResult: the observed bias should be subtracted from the reported result.",
                "MethodCorrection: the method already contains a technically defined correction.",
              ],
            },
            {
              title: "Avoid common mistakes",
              items: [
                "Do not apply a correction twice: either already in the measured value or documented through the mode.",
                "Base the correction decision on an SOP, validation report or lab rule.",
              ],
            },
          ],
        },
      },
    },
    components: {
      title: "What do I enter here?",
      body: {
        intro:
          "Additional components capture uncertainty contributions that are not already covered by precision or bias.",
        sections: [
          {
            title: "Data source",
            items: [
              "Calibration certificates, volume information, purity, sampling, dilution, temperature or other SOP contributions.",
              "Each component is documented as a standard uncertainty in the result unit.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not enter contributions twice if they are already covered by precision or bias data.",
              "Expanded uncertainties from certificates must first be converted technically to standard uncertainties.",
              "Enter source and distribution so the audit report remains traceable.",
            ],
          },
        ],
      },
    },
    calculation: {
      title: "How does the calculation work?",
      body: {
        intro:
          "Calculation runs exclusively in the engine. The UI sends the project state, displays status, result, budget and warnings, and does not alter engine texts.",
        sections: [
          {
            title: "Check before starting",
            items: [
              "Project master-data unit, precision unit, bias unit and result unit match.",
              "The intended precision and bias modes are selected and structurally complete.",
              "Additional components contain standard uncertainties, not result values or percentages in the wrong scale.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not keep using an old result after input changes; the app marks it as outdated.",
              "Do not ignore warnings: they come from the engine and stay visible unchanged.",
            ],
          },
        ],
      },
    },
    trace: {
      title: "How do I read the calculation trace?",
      body: {
        intro:
          "The calculation trace is the engine Explain trace. It shows formula IDs, inputs, intermediate results, rounding and warnings per step.",
        sections: [
          {
            title: "Data source",
            items: [
              "All entries come from the latest engine calculation and are not reformulated in the frontend.",
              "Formula IDs refer to the selected profile and support technical review.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not confuse trace numbers with local UI formatting; the trace shows engine output.",
              "If values differ from expectations, first check whether the project was recalculated after input changes.",
            ],
          },
        ],
      },
    },
    validation: {
      title: "What happens during validation?",
      tip:
        "Without a reference directory, only inline validation runs. With a directory, the engine also checks reference cases with expected results, tolerances and warning codes.",
      body: {
        intro:
          "Validation is an engine check: inline for the current project and optionally against stored reference suites.",
        sections: [
          {
            title: "Data source",
            items: [
              "Inline data come from the loaded project.",
              "Reference data live as files in the selected reference directory and contain expected values, tolerances and expected warning codes.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not confuse the reference folder with the project folder.",
              "Read warning-code deviations as a test signal; the UI creates no warning codes.",
              "Distinguish Failed from Invalid: Failed is a technical deviation, Invalid is a test case that cannot be evaluated.",
            ],
          },
        ],
      },
    },
    export: {
      title: "What does the report contain?",
      body: {
        intro:
          "Export creates an audit report through the engine. The UI selects format and target path and displays prerequisites.",
        sections: [
          {
            title: "Data source",
            items: [
              "Report contents come from project, latest calculation, engine warnings and loaded calculation trace.",
              "PDF is readable, JSON machine-readable, CSV tabular.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Recalculate before exporting if inputs changed.",
              "Choose a target path including file name and matching extension.",
              "Do not confuse engine warnings in the report with UI hints; they remain original engine data.",
            ],
          },
        ],
      },
    },
    settings: {
      title: "What do settings affect?",
      body: {
        intro:
          "Settings affect display, language, engine connection and default folders. They do not change technical formulas or engine warnings.",
        sections: [
          {
            title: "Data source",
            items: [
              "Language controls UI text only; locale controls number and date display.",
              "Formula profile path and engine port determine which engine resources are reachable.",
              "The reference directory is used for optional reference validation.",
            ],
          },
          {
            title: "Avoid common mistakes",
            items: [
              "Do not confuse language and locale with calculation parameters.",
              "For profile.unknown, check the formula profile path.",
              "Leave the reference directory empty when inline validation only is intended.",
            ],
          },
        ],
      },
    },
    glossary: {
      title: "Glossary",
      body: {
        intro:
          "Short terms for technical review. The definitions explain the display and do not replace engine calculation.",
        glossary: {
          title: "Terms",
          entries: [
            {
              term: "Standard uncertainty",
              definition: "Uncertainty contribution expressed as a standard deviation.",
            },
            {
              term: "Combined standard uncertainty",
              definition: "Overall standard uncertainty from the included contributions.",
            },
            {
              term: "Expanded uncertainty",
              definition: "Reported uncertainty after applying the k factor.",
            },
            {
              term: "k factor",
              definition: "Coverage factor from the profile for the reported uncertainty.",
            },
            {
              term: "Bias",
              definition: "Systematic difference between observed value and reference value.",
            },
            {
              term: "Residual uncertainty",
              definition: "Uncertainty documented as the remaining contribution after bias correction.",
            },
            {
              term: "Validation",
              definition: "Check of a project or reference case against defined expectations.",
            },
            {
              term: "Reference value",
              definition: "Technically assigned target or certificate value of a reference source.",
            },
            {
              term: "Tolerance",
              definition: "Allowed difference between expected and actual value in a validation case.",
            },
          ],
        },
      },
    },
  },
  onboarding: {
    title: "Getting started",
    intro: "Six steps from creating a project to a finished report.",
    dismiss: "Dismiss onboarding",
    progress: (done: number, total: number) => `${done} of ${total} steps`,
    status: {
      done: "done",
      active: "current",
      todo: "to do",
    },
    steps: {
      projekt: {
        title: "Create a project",
        description: "Enter master data and method.",
        cta: "Create project",
      },
      messdaten: {
        title: "Enter measurement data",
        description: "Capture precision and — depending on the mode — bias/reference data.",
        cta: "Enter data",
      },
      berechnen: {
        title: "Calculate",
        description: "Let the engine compute the uncertainty.",
        cta: "Go to calculation",
      },
      ergebnis: {
        title: "Review the result",
        description: "Trace the calculation path and contributions.",
        cta: "Open calculation path",
      },
      validieren: {
        title: "Validate",
        description: "Optionally check against reference cases.",
        cta: "Go to validation",
      },
      exportieren: {
        title: "Export",
        description: "Generate the report from the engine.",
        cta: "Go to export",
      },
    },
  },
  demo: {
    openAction: "Open demo",
    opened: "Demo project loaded — all data is synthetic.",
    templateName: "Demo project (synthetic)",
    templateSummary: "Fully populated example: precision, bias with correction, additional components.",
  },
  history: {
    trendTitle: "Calculation history",
    trendSubtitle: "Local convenience feature to compare calculation states — not an audit record, not included in reports.",
    notice:
      "Locally stored calculation states for this project (max. 50). Values come unchanged from the engine; no new calculations are derived from the history.",
    dashboardTitle: "History",
    dashboardSubtitle: "Most recent local calculations for this project.",
    emptyTitle: "No history yet",
    emptyHint: "The local history appears here after a successful calculation.",
    clear: "Clear history",
    removeEntry: "Delete entry",
    openTrend: "Open history",
    latest: "Latest",
    entryCount: (n: number) => (n === 1 ? "1 entry" : `${n} entries`),
    expanded: "Expanded uncertainty",
    relative: "Relative uncertainty",
    colTime: "Time",
    colMeasured: "Measured value",
    colCombined: "u_c",
    colExpanded: "U",
    colRelative: "rel. U",
    colCoverage: "k",
    colWarnings: "Warn.",
    colProfileVersion: "Profile version",
    colActions: "Action",
  },
  analysis: {
    curve: {
      title: "u(c) curve",
      subtitle: "Uncertainty across a concentration/measurement range — computed by the engine.",
      topDownBadge: "Top-down",
      topDownNotice:
        "Top-down evaluation across support points. No GUM/Monte Carlo. The engine computes the curve and crossover; the UI only visualizes.",
      min: "Min",
      max: "Max",
      points: "Support points",
      pointsHint: "2 – 1000",
      rangeInvalid: "Invalid range: min < max and at least 2 support points.",
      calculate: "Compute curve",
      calculating: "Computing …",
      emptyTitle: "No curve yet",
      emptyHint: "Choose a range and press “Compute curve” to display the engine's u(c) curve.",
      showChart: "Chart",
      showTable: "Table",
      viewToggle: "Switch view",
      profileLine: (profileId: string, version: string) => `Profile: ${profileId} · version ${version}`,
      axisX: "Concentration",
      axisAbsolute: "Expanded uncertainty",
      axisRelative: "Relative uncertainty",
      combined: "Combined standard uncertainty",
      crossoverShort: "Crossover",
      crossoverTitle: "Crossover point",
      crossoverDetail: (x: string, unit: string, abs: string, rel: string) =>
        `at ${x} ${unit} — absolute ${abs} ${unit}, relative ${rel} %`,
      crossoverNone:
        "No unambiguous crossover point determinable in the selected range (no switch point configured or outside the range).",
    },
  },
  tokens: {
    Passed: "Passed",
    Failed: "Failed",
    Invalid: "Invalid",
    Warning: "Warning",
    Error: "Error",
    Info: "Info",
    Success: "Success",
    dummy: "Dummy",
    reference: "Reference",
    "hand-calculated": "Hand-calculated",
  },
  sidecar: {
    startFailed: "Engine sidecar could not be started",
    port: "Port",
    engine: "Engine",
    formulas: "Formulas",
  },
  charts: {
    budgetTitle: "Uncertainty budget",
    budgetSubtitle: "Contributions and percentages from the engine — no UI calculation.",
    budgetEmpty: "The budget appears after calculation.",
    budgetSummary: "Budget summary",
    budgetComponent: "Component",
    budgetPercent: "Share",
    standardUncertainty: "Standard uncertainty",
    varianceContribution: "Variance contribution",
    varianceShare: "Variance share",
    absoluteContribution: "Absolute contribution",
    varianceShareHelp:
      "Variance share = this component's contribution to the total variance (uᵢ² ÷ uc²). It describes the influence, not the magnitude, of the component.",
    sharesSumHelp:
      "Why do the shares add up to 100 %? They fully partition the total variance — each component gets its variance share, and together they make up the whole variance.",
    combinedSmallerHelp:
      "Why is the combined uncertainty still smaller? Uncertainties add in quadrature (uc = √Σuᵢ²), not linearly. So uc is smaller than the sum of the individual contributions.",
    budgetShareNote:
      "Note: budget shares are not uncertainties but variance shares — they describe each component's influence on the total variance, not its magnitude.",
    topContribution: "Top component",
    contributionCount: "Contributions",
    dominantContribution: (label: string, percent: string) =>
      `Dominant source: ${label} (${percent} %)`,
    dominantWarning: "A single contribution is above 50%.",
    topFive: "Top 5 components",
    budgetCategories: {
      precision: "Precision",
      bias: "Bias",
      additional: "Additional",
    } as Record<string, string>,
    precision: "Precision",
    bias: "Bias",
    biasResidual: "Bias (residual)",
    combined: "Combined",
    expanded: "Expanded",
    additionalPrefix: "Additional",
    valueTable: "Values as table",
    warningDistributionTitle: "Warnings by category",
    validationOverviewTitle: "Validation overview",
    validationMatrixTitle: "Suite × case matrix",
    validationSummaryTitle: "Validation metrics",
    validationToleranceTitle: "Tolerance view",
    validationHotspotsTitle: "Failure hotspots",
    validationNavigationTitle: "Failure navigation",
    passRate: "Pass rate",
    failedCount: "Fail count",
    invalidCount: "Invalid count",
    noData: "No data available.",
    validationMatrixSearch: "Search suites, cases, metrics",
    validationStatusFilter: "Status filter",
    validationFilterAll: "All",
    validationFilterFailedInvalid: "Failed/Invalid",
    validationMatrixShowing: (
      visibleSuites: number,
      totalSuites: number,
      visibleCases: number,
      totalCases: number,
    ) =>
      `Showing: ${visibleSuites} of ${totalSuites} suites, ${visibleCases} of ${totalCases} cases`,
    validationSuiteWindow: "Suites",
    validationCaseWindow: "Cases",
    validationMatrixNoMatches: "No matches in the current filter.",
    validationNoFailures: "No errors or deviations present.",
    validationFirstFaultySuite: "First faulty suite",
    validationFirstFaultyMetric: "First faulty metric",
    validationPreviousError: "Previous error",
    validationNextError: "Next error",
    validationErrorCount: (count: number) => `${count} error anchors found.`,
    validationActiveError: (index: number, total: number, label: string) =>
      `Error ${index} of ${total}: ${label}`,
    validationTopErrors: "Most common errors",
    validationTopFailedMetrics: "Most common failed metrics",
    validationNoFailedMetrics: "No failed metrics.",
    validationFrequencyBySuite: "Frequency by suite",
    validationFrequencyByCategory: "Frequency by category",
    validationFailureCategories: {
      "suite-status": "Suite status",
      "case-status": "Case status",
      "failed-metric": "Failed metric",
      "invalid-reason": "Invalid reason",
      schema: "Schema",
      warning: "Warning codes",
    } as Record<string, string>,
  },
};
