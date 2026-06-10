# Priority A Reference Validation Notes

This document records the requested public reference cases and the decision for
the current MVP. A case is only added as executable JSON when the current
project model can represent the source inputs without synthetic helper values,
reverse-engineered replicate series, or changes to the calculation logic.

## Executable Cases Added

### Nordtest TR 537 - BOD CRM

- File: `samples/reference-validation/public/nordtest-tr537-bod-crm.json`
- Source: Nordtest TR 537, Edition 4, 2017.
- URL: https://nordtest.info/images/documents/nt-technical-reports/NT_TR_537_edition4_English_Handbook_for_calculation_of_measurement_uncertainty_in_environmental_laboratories.pdf
- Source location: section 8.2, Example A, page 28 of 51; Appendix 7, page 43 of 51.
- Input data captured:
  - CRM certified value: 206 +/- 5 mg/L O2.
  - Standard uncertainty of reference value: 2.5 mg/L.
  - x1/x2 CRM measurements from Appendix 7.
  - Exact pair means used as precision and CRM observed values: 217.0, 213.5,
    215.5, 211.0, 208.5, 218.0, 214.5, 205.5, 208.5, 225.5, 218.0, 207.5,
    219.0, 207.5, 221.0, 217.5, 217.0, 220.5 mg/L.
- Published intermediate values:
  - Average: 214.8 mg/L.
  - s: 5.6 mg/L.
  - s: 2.6 %.
  - Bias: +8.8 mg/L or 4.3 %.
  - u(Cref): 2.5 mg/L or 1.2 %.
  - u(bias): 4.5 %.
  - uc: 5.2 %.
- Published final values:
  - U = 10.4 %, rounded/reported as about 11 %.
- Tolerances:
  - Mean and bias: +/- 0.1 mg/L.
  - Standard deviation: +/- 0.1 mg/L.
  - Relative bias and expanded relative uncertainty: +/- 0.1 percentage points.
- Note:
  - The public text uses relative combination. The current MVP calculates absolute
    components and then reports relative U from the configured result value. This
    still validates the published U for this case within tolerance.

## Not Added As Executable JSON

### Nordtest TR 537 - NH4-N

- Source location: section 3.2, pages 9-11 of 51; section 8.1, page 26 of 51;
  Appendix 4, page 40 of 51; Appendix 5, page 41 of 51.
- Available source data:
  - Control sample level: 200 ug/L.
  - Control limits: 2s = +/- 6.68 ug/L = 3.34 % relative.
  - u(Rw): 3.34 / 2 = 1.67 %.
  - PT bias values: +2.5, +2.7, +1.9, +1.4, +1.8, +2.9 %.
  - RMSbias: 2.26 %.
  - u(Cref): 1.52 %.
  - u(bias): 2.73 %.
  - uc: 3.20 %.
  - U: 6.40 %, reported as 7 %.
  - Appendix 5 also provides duplicate raw data for a separate measurement-range
    discussion.
- Reason not executable in current MVP:
  - The published case uses a control-limit-derived precision component. The MVP
    has no precision input mode for a documented standard uncertainty or control
    limit. Encoding 1.67 % as artificial replicate data would violate the
    no-synthetic-values rule.
- Proposed future tolerance:
  - u(Rw), RMSbias, u(Cref), u(bias), uc: +/- 0.01 percentage points.
  - U: +/- 0.1 percentage points before final reporting rounding.

### Nordtest TR 537 - BOD PT

- Source location: section 8.2, Example B, page 29 of 51; Table 6, page 27 of 51;
  Appendix 7, page 43 of 51.
- Available source data:
  - Internal quality control s: 2.6 % at 206 mg/L O2.
  - PT assigned/lab results: 154/161, 219/210, 176/180 mg/L.
  - PT bias values: +4.5, -4.1, +2.3 %.
  - u(Crefi): 1.50, 1.32, 2.25 %.
  - RMSbias: 3.76 %.
  - u(Cref): 1.69 %.
  - u(bias): 4.12 %.
  - uc: 4.87 %.
  - U: 9.7 %, reported as 10 %.
- Reason not executable in current MVP:
  - The source combines a published relative precision summary with relative PT
    bias values. The MVP lacks a source-backed "summary standard uncertainty"
    precision input. Converting the case into artificial percent replicates would
    create synthetic data.
- Proposed future tolerance:
  - RMSbias, u(Cref), u(bias), uc: +/- 0.02 percentage points.
  - U: +/- 0.1 percentage points before final reporting rounding.

### Nordtest TR 537 - PCB CRM

- Source location: section 8.3, Example C, page 30 of 51.
- Available source data:
  - Control sample/CRM level: 150 ug/kg dry matter.
  - sRw: 8 %.
  - Certified value: 152 +/- 14 ug/kg.
  - Average result: 144 ug/kg.
  - Bias: 5.3 %.
  - sbias: 8 %, n = 22.
  - u(Cref): 14 / 2 = 7 ug/kg = 4.6 % relative.
  - u(bias): 7.22 %.
  - uc: 10.8 %.
  - U: 21.6 %, reported as 22 %.
- Reason not executable in current MVP:
  - The source gives summary statistics, not the 22 CRM observations. The MVP
    single-reference strategy requires observed values to calculate standard
    error and residual bias uncertainty. Constructing 22 values from mean and s
    would be reverse engineering.
- Proposed future tolerance:
  - u(bias), uc: +/- 0.02 percentage points.
  - U: +/- 0.1 percentage points before final reporting rounding.

### Nordtest TR 537 - PCB PT

- Source location: section 8.3, Example D, page 31 of 51.
- Available source data:
  - sRw: 8 %.
  - PT bias values: -2, -12, -5 %.
  - RMSbias: 7.6 %.
  - u(Crefi): 2.7, 2.5, 3.5 %.
  - u(Cref): 2.9 %.
  - u(bias): 8.1 %.
  - uc: 11.4 %.
  - U: 22.8 %, reported as 23 %.
- Reason not executable in current MVP:
  - The source gives summary precision and PT bias percentages. The MVP cannot
    accept u(Rw) as a documented standard uncertainty and would need synthetic
    precision replicates to run this case.
- Proposed future tolerance:
  - RMSbias, u(Cref), u(bias), uc: +/- 0.02 percentage points.
  - U: +/- 0.1 percentage points before final reporting rounding.

### Eurachem/CITAC MUPR 2026 - B1

- Source: Eurachem/CITAC Guide, Evaluation of measurement uncertainty from
  in-house precision and recovery data, First Edition, 2026.
- URL: https://www.eurachem.org/images/stories/Guides/pdf/MUPR_2026_EN_v01.pdf
- Source location: Appendix B, Example B1, pages 33-39.
- Available source data:
  - Nitrate in drinking water by ion chromatography.
  - Spiked level: 0.400 +/- 0.018 mg/L, k = 2.
  - Published table reports only selected rows and ellipsis, plus summaries:
    cbar = 0.3890 mg/L, sI = 0.0328 mg/L, sI/cbar = 8.43 %, n = 20.
  - Recovery: R = 97.2 %, uR = 0.0285.
  - Additional components: uDSS = 0.0095, uF = 0.022 for diluted samples.
  - Published final examples: at 0.261 mg/L, U = 0.0676 mg/L; at 50 mg/L,
    U = 9.26 mg/L.
- Reason not executable in current MVP:
  - The table omits some individual measurements, so complete raw input data are
    not publicly present in the example text. The published calculation also uses
    a concentration-dependent formula not implemented in the MVP formula set.

### Eurachem/CITAC MUPR 2026 - B2

- Source location: Appendix B, Example B2, pages 43-47.
- Available source data:
  - Nitrate precision model with two spiking levels and concentration intervals.
  - Table B2.2 publishes selected rows with ellipsis, cbar = 0.204 mg/L,
    sI = 0.0245 mg/L, RSD = 12.01 %, n = 20.
  - Table B2.3 publishes six complete measurements for sample 52/22:
    0.773, 0.732, 0.772, 0.817, 0.803, 0.812 mg/L; cbar = 0.7848 mg/L,
    sI = 0.0322 mg/L, RSD = 4.11 %, n = 6.
  - Overall recovery uncertainty: uR = 2.24 %.
  - Published final formula: U(I) = 2 * sqrt(0.0285^2 + cs^2 * 0.001166);
    U(II) = 0.169 * cs. At 50 mg/L, U = 8.45 mg/L.
- Reason not executable in current MVP:
  - One required input table contains omitted rows. The concentration-dependent
    interval formula and recovery aggregation are also not implemented in the MVP
    formula set.

### Eurachem/CITAC MUPR 2026 - B4

- Source location: Appendix B, Example B4, pages 52-55.
- Available source data:
  - Total As in sediments by HGAAS after microwave-assisted acid digestion.
  - Table B4.1: A1 15.693/0.460/2.93 %/n10; A2 15.88/1.97/12.4 %/n10;
    B 14.599/0.797/5.46 %/n10; C 6.461/0.312/4.83 %/n9.
  - Pooled relative precision excluding A2: 4.52 %.
  - Interval I: sI = 0.292 mg/kg for 1.3 to 6.46 mg/kg.
  - Interval II: sI relative = 4.52 % for 6.46 to 25 mg/kg.
  - CRM WQB-1 reference value: 23.00 +/- 1.84 mg/kg, k = 2.
  - CRM result: mean 21.040 mg/kg, sI = 0.779 mg/kg, n = 10.
  - Recovery: R = 0.9148, uR = 0.0381.
  - Significance check: 2.24 <= 2.26.
  - Published final formulas: U(I) = 2 * sqrt(0.292^2 + (w * 0.0381)^2);
    U(II) = 2 * w * sqrt(0.0452^2 + 0.0381^2).
- Reason not executable in current MVP:
  - The current MVP has no strategy for concentration-dependent interval formulas
    or recovery-as-relative-multiplier. It also cannot ingest the table's summary
    precision values directly without synthetic replicate data.

### Eurachem/CITAC MUPR 2026 - B5

- Source location: Appendix B, Example B5, pages 58-61.
- Available source data:
  - Same precision model as B4.
  - Spike amount: 3.761 ug As with relative standard uncertainty 0.92 %.
  - Table B5.1: A1&2 15.79/0.106/n10; AS 22.546/0.782/mS 0.5014/n10;
    C 6.461/0.312/n9; CS 14.31/1.83/mS 0.4955/n9; WQ-1 21.040/0.779/n10.
  - Spiked mass fractions: 7.501 mg/kg for AS and 7.591 mg/kg for CS.
  - Overall recovery: R = 0.9498.
  - Recovery standard uncertainty used in final model: uR = 0.0800.
  - t coverage factor: 4.30 for two degrees of freedom and 95 % confidence.
  - Published final formulas: U(I) = 4.30 * sqrt(0.292^2 + (w * 0.0800)^2);
    U(II) = 0.395 * w.
- Reason not executable in current MVP:
  - The current MVP does not implement the B5 recovery aggregation, t-based
    expansion, or concentration-dependent interval formulas. Using equivalent
    additional components would bypass the formula under validation.
