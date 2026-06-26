import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { AppSidebar } from "./AppSidebar";
import { ResultRail } from "./ResultRail";
import { WarningHub } from "./WarningHub";
import { StatusBar } from "./StatusBar";
import { SidecarErrorBanner } from "@/components/SidecarErrorBanner";
import { useUiStore } from "@/stores/ui-store";
import { useT } from "@/shared/i18n";

/**
 * Rahmen aller Screens: Header (oben), Sidebar (links), Content (Mitte),
 * Ergebnis-Rail (rechts), Warnungs-Hub + Statusleiste (unten).
 *
 * Layout-Fix (docs/17 §2.2/A1): Flexbox statt Breakpoint-gekoppeltem Grid —
 * Sidebar und Rail steuern ihre Breite selbst, dadurch kann es zwischen
 * 1024 und 1279 px keinen Spalten-/Sichtbarkeits-Versatz mehr geben.
 * Die Rail ist über ihre Mini-Leiste auf JEDER Breite präsent (Teil A2).
 *
 * `data-density` verdrahtet den Kompaktmodus (Teil A5) über CSS-Regeln in
 * styles/index.css.
 */
export function LayoutShell() {
  const t = useT();
  const density = useUiStore((s) => s.density);

  return (
    <div
      data-density={density}
      className="fixed inset-0 flex flex-col overflow-hidden bg-background text-foreground"
    >
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm text-foreground shadow focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {t.shell.skipToContent}
      </a>
      <Header />
      <SidecarErrorBanner />

      <div className="flex min-h-0 flex-1 overflow-hidden pb-8">
        <AppSidebar />
        <main
          id="main-content"
          tabIndex={-1}
          aria-label={t.shell.mainLabel}
          className="min-w-0 flex-1 overflow-hidden outline-none"
        >
          <Outlet />
        </main>
        <ResultRail />
      </div>

      <footer className="fixed inset-x-0 bottom-0 z-50" aria-label={t.shell.statusBarLabel}>
        <WarningHub />
        <StatusBar />
      </footer>
    </div>
  );
}
