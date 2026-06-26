# Pre-Release Hardening Plan

This plan translates the UI/project review findings into release-readiness work
for the public `v0.1.0` beta. It is an issue-style backlog, not a release
decision. No item here grants ISO/IEC 17025 conformity, accreditation readiness,
or production validation by itself.

## Scope For This First PR

- Clarify public pre-release/beta status.
- State that the software is not validated or accredited production software.
- Mark Top-down as the stable core path.
- Mark GUM/GUF and Monte Carlo as active beta/experimental features until
  reference validation is expanded.
- Mark Hybrid as prepared, but not actively computed.
- Correct reference-validation documentation around synthetic dummy suites and
  the existing public Nordtest reference case.
- Do not change calculation logic.

## Issue Backlog

### P0 - Validation Basis

The project needs a release-gating validation dossier before it can be described
as production-ready. Dummy suites must stay clearly synthetic, public reference
cases need source/version/location/tolerance traceability, and CI should expose a
separate release gate that can fail on missing real-reference coverage.

Acceptance direction:
- Separate dummy, hand-calculated, and public-reference validation outcomes.
- Add more public or otherwise auditable reference cases without synthetic
  helper values.
- Publish a validation matrix by formula/method/status.
- Keep user-facing copy explicit that labs remain responsible for validation and
  release.

### P1 - Method Status: Top-down, GUF, Monte Carlo, Hybrid

Top-down is the current stable core. GUF and Monte Carlo are active but beta
until validated against a broader reference set. Hybrid is a prepared data model
only and must not be presented as an active calculation.

Acceptance direction:
- One method-status table in docs and UI copy.
- Method badges state stable/beta/prepared consistently.
- Report metadata includes the selected method status.

### P1 - Reports And PDF

PDF/CSV/JSON export exists, but the readable PDF is not yet a polished audit
document. Unicode, layout, pagination, locale-aware labels, signatures, report
versions, and method-status metadata need hardening.

Acceptance direction:
- Unicode-capable PDF renderer.
- Professional report layout with page numbers and clear method/profile version.
- Explicit beta/pre-release disclaimer in reports.
- Export tests cover German umlauts and method-status labels.

### P1 - Monte Carlo Limits

Monte Carlo currently runs synchronously with a fixed sample count and no
adaptive convergence, correlation support, or job/progress model.

Acceptance direction:
- Keep the fixed-sample limitation visible in UI, docs, warnings, and reports.
- Add cancellation/progress/job handling before large runs are recommended.
- Validate convergence behavior and supported distributions before production
  claims.

### P1/P2 - API And Path Security Frame

The engine is intended as a local desktop sidecar, but path-based load/save/export
endpoints and optional non-loopback binding need a documented security frame.

Acceptance direction:
- Document desktop-only loopback expectations.
- Avoid recommending `0.0.0.0` outside controlled development scenarios.
- Consider path allowlists/sandboxing or Tauri-mediated file access for broader
  deployment.

### P2 - Workflow And Data Quality

The UI currently separates structural presence from domain plausibility. That
is helpful for early guidance, but professional use needs stronger data-quality
states and import feedback.

Acceptance direction:
- Add data-quality status next to the existing workflow status.
- Surface row-level parsing and plausibility problems instead of silently
  dropping invalid entries.
- Add import review steps for pasted CSV/Excel-like data.

### P2 - i18n Remainders

The typed DE/EN catalog is a good base, but hard-coded UI strings and report
tokens still need a guardrail.

Acceptance direction:
- Add tests or linting for hard-coded user-facing strings outside the catalog.
- Map report/display tokens to localized labels while preserving original engine
  tokens for traceability.

### P2 - UX Dialogs And Logging

Native confirm dialogs and console-only error logging are acceptable for early
beta, but not the professional target.

Acceptance direction:
- Replace browser `confirm` flows with app-native dialogs.
- Add structured local app logs for UI crashes/sidecar failures.
- Document where logs live and how users can attach them to issues.
