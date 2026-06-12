import type { ReferenceValidationSuiteDetails } from "@/schemas";

export const nordtestReferenceSuite: ReferenceValidationSuiteDetails = {
  suiteId: "nordtest-tr537-bod-crm",
  suiteName: "Nordtest TR 537 Edition 4 - BOD CRM",
  dataStatus: "reference",
  status: "Passed",
  schemaErrors: [],
  cases: [
    {
      caseId: "nordtest-tr537-bod-crm-001",
      caseName: "BOD in wastewater, internal quality control plus one CRM",
      status: "Passed",
      invalidReason: "",
      expectedWarningCodes: ["precision.too-few-values"],
      actualWarningCodes: ["precision.too-few-values"],
      metricComparisons: [
        {
          metricName: "reportedValue",
          expected: 206,
          actual: 206,
          tolerance: 0,
          difference: 0,
          passed: true,
        },
        {
          metricName: "precisionStandardUncertainty",
          expected: 5.6,
          actual: 5.5816,
          tolerance: 0.1,
          difference: -0.01839999999999975,
          passed: true,
        },
        {
          metricName: "relativeUncertaintyPercent",
          expected: 10.4,
          actual: 10.44,
          tolerance: 0.1,
          difference: 0.03999999999999915,
          passed: true,
        },
      ],
    },
  ],
};

export const handCalculatedReferenceSuite: ReferenceValidationSuiteDetails = {
  suiteId: "hc-bias-correction-residual",
  suiteName: "RC-Validierung - Bias-Korrektur und Restunsicherheit (handgerechnet)",
  dataStatus: "hand-calculated",
  status: "Passed",
  schemaErrors: [],
  cases: [
    {
      caseId: "hc-bias-correction-residual-001",
      caseName: "Einzelreferenz mit Bias-Korrektur (CorrectedResult)",
      status: "Passed",
      invalidReason: "",
      expectedWarningCodes: ["precision.too-few-values", "bias.too-few-values"],
      actualWarningCodes: ["precision.too-few-values", "bias.too-few-values"],
      metricComparisons: [
        {
          metricName: "reportedValue",
          expected: 10,
          actual: 10,
          tolerance: 0.001,
          difference: 0,
          passed: true,
        },
        {
          metricName: "reportedExpandedUncertainty",
          expected: 0.7572,
          actual: 0.7572,
          tolerance: 0.0001,
          difference: 0,
          passed: true,
        },
      ],
    },
  ],
};

export const invalidReferenceSuite: ReferenceValidationSuiteDetails = {
  suiteId: "broken-suite",
  suiteName: "Broken Suite",
  dataStatus: "dummy",
  status: "Invalid",
  schemaErrors: ["$.cases[0]: Pflichtfeld 'project' fehlt."],
  cases: [
    {
      caseId: "broken-case",
      caseName: "Broken Case",
      status: "Invalid",
      invalidReason: "Testfall nicht auswertbar: Unknown validation metric 'x'.",
      expectedWarningCodes: ["expected.warning"],
      actualWarningCodes: ["other.warning"],
      metricComparisons: [
        {
          metricName: "x",
          expected: 1,
          actual: 2,
          tolerance: 0.1,
          difference: 1,
          passed: false,
        },
      ],
    },
  ],
};

export const failedReferenceSuite: ReferenceValidationSuiteDetails = {
  suiteId: "failed-suite",
  suiteName: "Failed Suite",
  dataStatus: "reference",
  status: "Failed",
  schemaErrors: [],
  cases: [
    {
      caseId: "failed-case",
      caseName: "Failed Case",
      status: "Failed",
      invalidReason: "",
      expectedWarningCodes: ["expected.warning", "missing.warning"],
      actualWarningCodes: ["expected.warning", "extra.warning"],
      metricComparisons: [
        {
          metricName: "relativeUncertaintyPercent",
          expected: 10,
          actual: 12,
          tolerance: 0.1,
          difference: 2,
          passed: false,
        },
      ],
    },
    {
      caseId: "passed-case-in-failed-suite",
      caseName: "Passed Case In Failed Suite",
      status: "Passed",
      invalidReason: "",
      expectedWarningCodes: [],
      actualWarningCodes: [],
      metricComparisons: [
        {
          metricName: "reportedValue",
          expected: 1,
          actual: 1,
          tolerance: 0,
          difference: 0,
          passed: true,
        },
      ],
    },
  ],
};

export const suiteWithoutCases: ReferenceValidationSuiteDetails = {
  suiteId: "empty-suite",
  suiteName: "Empty Suite",
  dataStatus: "reference",
  status: "Passed",
  schemaErrors: [],
  cases: [],
};

export const referenceSuitesFixture: ReferenceValidationSuiteDetails[] = [
  nordtestReferenceSuite,
  handCalculatedReferenceSuite,
];
