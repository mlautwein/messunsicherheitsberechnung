import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { AppSidebar } from "./AppSidebar";
import { ResultRail } from "./ResultRail";
import { WarningHub } from "./WarningHub";
import { StatusBar } from "./StatusBar";
import { SidecarErrorBanner } from "@/components/SidecarErrorBanner";

/**
 * Rahmen aller Screens: Header (oben), Sidebar (links), Content (Mitte),
 * Ergebnis-Rail (rechts), Warnungs-Hub + Statusleiste (unten).
 */
export function LayoutShell() {
  return (
    <div className="grid h-full grid-rows-[auto_auto_1fr_auto] bg-background text-foreground">
      <Header />
      <SidecarErrorBanner />

      <div className="grid min-h-0 grid-cols-[15rem_1fr] xl:grid-cols-[15rem_1fr_auto]">
        <AppSidebar />
        <main className="min-w-0 overflow-y-auto p-6">
          <Outlet />
        </main>
        <ResultRail />
      </div>

      <div>
        <WarningHub />
        <StatusBar />
      </div>
    </div>
  );
}
