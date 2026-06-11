import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderCog,
  Target,
  Scale,
  Calculator,
  GitBranch,
  ShieldCheck,
  FileDown,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { routes } from "@/app/routes";
import { strings } from "@/shared/i18n/strings";
import { cn } from "@/shared/lib/utils";

interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}
interface NavGroup {
  label: string;
  entries: NavEntry[];
}

const groups: NavGroup[] = [
  {
    label: strings.navGroups.workspace,
    entries: [{ to: routes.dashboard, label: strings.nav.dashboard, icon: LayoutDashboard, end: true }],
  },
  {
    label: strings.navGroups.projekt,
    entries: [
      { to: routes.projekt, label: strings.nav.projekt, icon: FolderCog },
      { to: routes.praezision, label: strings.nav.praezision, icon: Target },
      { to: routes.bias, label: strings.nav.bias, icon: Scale },
    ],
  },
  {
    label: strings.navGroups.auswertung,
    entries: [
      { to: routes.berechnung, label: strings.nav.berechnung, icon: Calculator },
      { to: routes.rechenweg, label: strings.nav.rechenweg, icon: GitBranch },
      { to: routes.validierung, label: strings.nav.validierung, icon: ShieldCheck },
    ],
  },
  {
    label: strings.navGroups.ausgabe,
    entries: [{ to: routes.export, label: strings.nav.export, icon: FileDown }],
  },
  {
    label: strings.navGroups.system,
    entries: [{ to: routes.einstellungen, label: strings.nav.einstellungen, icon: Settings }],
  },
];

export function AppSidebar() {
  return (
    <nav aria-label="Hauptnavigation" className="flex h-full flex-col gap-4 overflow-y-auto border-r border-border bg-card p-3">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.entries.map((entry) => {
              const Icon = entry.icon;
              return (
                <li key={entry.to}>
                  <NavLink
                    to={entry.to}
                    end={entry.end}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                        isActive
                          ? "bg-secondary font-medium text-secondary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                      )
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {entry.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
