# Messunsicherheit UI (Phase 2.1 Grundgeruest)

TypeScript-/React-/Tauri-Oberflaeche ueber der Engine.Host-API v1.0. **Reine
Anzeige-/Eingabeschicht** — die UI rechnet nicht, formatiert keine
audit-relevanten Werte neu und dupliziert keine Engine-Logik
(siehe `docs/14`, `docs/15`).

## Stack
React 19 · TypeScript · Vite 6 · Tailwind 3 + shadcn/ui · Zustand ·
TanStack Query · React Hook Form + Zod · Vitest · Playwright · Tauri 2.

## Befehle
```bash
npm install
npm run codegen     # Vertragstypen aus schemas/engine-api/* generieren
npm run dev         # Vite-Dev-Server (http://127.0.0.1:5173)
npm run build       # Typecheck + Web-Build
npm run test:run    # Vitest (Unit/Komponente, MSW-Mocks)
npm run e2e         # Playwright (benoetigt: npx playwright install)
```

## Struktur (Auszug, vgl. docs/15)
```
src/
  app/        Shell, Router, Provider
  pages/      Routen-Einstiege (9 Bereiche)
  features/   Fachlogik je Feature (project/precision/bias/calculation/…)
  components/ praesentationale Bausteine (+ ui/ shadcn)
  shared/     lib/hooks/config/i18n
  api/        Engine-Client (transport-agnostisch)
  stores/     Zustand (project/ui/settings)
  schemas/    generated/ (Vertragstypen) + forms/ (Zod)
tests/        unit/ · e2e/ · mocks/ · fixtures/
src-tauri/    Tauri-Host (Phase 2.1: konfiguriert, nicht kompiliert)
```

## Engine-Verbindung
Default `http://127.0.0.1:5217` (Loopback-Sidecar). Im Browser-Dev ohne Engine
steht die Statusanzeige korrekt auf „nicht erreichbar".
