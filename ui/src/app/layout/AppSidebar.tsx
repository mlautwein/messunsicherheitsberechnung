import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderCog,
  Target,
  Scale,
  Calculator,
  GitBranch,
  GitCompareArrows,
  ShieldCheck,
  FileDown,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { routes } from "@/app/routes";
import { Button } from "@/components/ui/button";
import { useUiStore, effectiveCollapsed } from "@/stores/ui-store";
import { useIsWideLayout } from "@/shared/hooks/use-media-query";
import { useProjectStatus } from "@/features/project/use-project-status";
import type { ProjectStepId, StepState } from "@/features/project/project-status";
import { useT, type Messages } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

interface NavEntry {
  to: string;
  labelKey: keyof Messages["nav"];
  icon: LucideIcon;
  end?: boolean;
  /** Zuordnung zum Projektstatus-Schritt (B3); ohne Zuordnung kein Indikator. */
  step?: ProjectStepId;
}
interface NavGroup {
  labelKey: keyof Messages["navGroups"];
  entries: NavEntry[];
}

const groups: NavGroup[] = [
  {
    labelKey: "workspace",
    entries: [{ to: routes.dashboard, labelKey: "dashboard", icon: LayoutDashboard, end: true }],
  },
  {
    labelKey: "projekt",
    entries: [
      { to: routes.projekt, labelKey: "projekt", icon: FolderCog, step: "stammdaten" },
      { to: routes.praezision, labelKey: "praezision", icon: Target, step: "praezision" },
      { to: routes.bias, labelKey: "bias", icon: Scale, step: "bias" },
    ],
  },
  {
    labelKey: "auswertung",
    entries: [
      { to: routes.berechnung, labelKey: "berechnung", icon: Calculator, step: "berechnung" },
      { to: routes.rechenweg, labelKey: "rechenweg", icon: GitBranch },
      { to: routes.validierung, labelKey: "validierung", icon: ShieldCheck, step: "validierung" },
      { to: routes.vergleich, labelKey: "vergleich", icon: GitCompareArrows },
    ],
  },
  {
    labelKey: "ausgabe",
    entries: [{ to: routes.export, labelKey: "export", icon: FileDown, step: "export" }],
  },
  {
    labelKey: "system",
    entries: [{ to: routes.einstellungen, labelKey: "einstellungen", icon: Settings }],
  },
];

/** Dezenter Status-Punkt je Navigationseintrag (B3, keine Ampel-Optik). */
function StepDot({ state, label }: { state: StepState; label: string }) {
  const tone =
    state === "complete"
      ? "bg-success"
      : state === "stale"
        ? "bg-warning"
        : state === "incomplete"
          ? "border border-muted-foreground/60 bg-transparent"
          : "bg-muted-foreground/30";
  return (
    <span className={cn("ml-auto size-1.5 shrink-0 rounded-full", tone)} title={label}>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function AppSidebar() {
  const t = useT();
  const stored = useUiStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  const isWide = useIsWideLayout();
  // Stufe S (<1280 px): initial eingeklappt; Nutzerentscheidung übersteuert.
  const collapsed = effectiveCollapsed(stored, isWide);
  const { steps, hasProject } = useProjectStatus();
  const stepState = new Map(steps.map((step) => [step.id, step.state]));

  return (
    <nav
      aria-label={t.shell.sidebarLabel}
      className={cn(
        "flex h-full shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-card p-3 transition-[width]",
        collapsed ? "w-14 items-stretch px-1.5" : "w-60",
      )}
    >
      <div className="min-h-0 flex-1 space-y-4">
        {groups.map((group) => (
          <div key={group.labelKey}>
            {!collapsed ? (
              <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t.navGroups[group.labelKey]}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {group.entries.map((entry) => {
                const Icon = entry.icon;
                const label = t.nav[entry.labelKey];
                const state = hasProject && entry.step ? stepState.get(entry.step) : undefined;
                const accessibleLabel = state ? `${label}, ${t.stepStatus[state]}` : label;
                return (
                  <li key={entry.to}>
                    <NavLink
                      to={entry.to}
                      end={entry.end}
                      title={collapsed ? label : undefined}
                      aria-label={accessibleLabel}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                          collapsed && "justify-center px-0",
                          isActive
                            ? "bg-secondary font-medium text-secondary-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )
                      }
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      {!collapsed ? (
                        <>
                          <span className="min-w-0 truncate">{label}</span>
                          {state ? (
                            <StepDot state={state} label={`${label}: ${t.stepStatus[state]}`} />
                          ) : null}
                        </>
                      ) : (
                        <span className="sr-only">{label}</span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setSidebarCollapsed(!collapsed)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? t.shell.sidebarExpand : t.shell.sidebarCollapse}
        title={collapsed ? t.shell.sidebarExpand : t.shell.sidebarCollapse}
        className="mx-auto shrink-0"
      >
        {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
      </Button>
    </nav>
  );
}
