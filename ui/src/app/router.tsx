import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";
import { LayoutShell } from "./layout/LayoutShell";
import { routes } from "./routes";

const DashboardPage = lazyPage(() =>
  import("@/pages/DashboardPage").then((module) => ({ default: module.DashboardPage })),
);
const ProjektPage = lazyPage(() =>
  import("@/pages/ProjektPage").then((module) => ({ default: module.ProjektPage })),
);
const ProjektWizardPage = lazyPage(() =>
  import("@/pages/ProjektWizardPage").then((module) => ({ default: module.ProjektWizardPage })),
);
const PraezisionPage = lazyPage(() =>
  import("@/pages/PraezisionPage").then((module) => ({ default: module.PraezisionPage })),
);
const BiasPage = lazyPage(() =>
  import("@/pages/BiasPage").then((module) => ({ default: module.BiasPage })),
);
const BerechnungPage = lazyPage(() =>
  import("@/pages/BerechnungPage").then((module) => ({ default: module.BerechnungPage })),
);
const RechenwegPage = lazyPage(() =>
  import("@/pages/RechenwegPage").then((module) => ({ default: module.RechenwegPage })),
);
const ValidierungPage = lazyPage(() =>
  import("@/pages/ValidierungPage").then((module) => ({ default: module.ValidierungPage })),
);
const ScenarioComparisonPage = lazyPage(() =>
  import("@/pages/ScenarioComparisonPage").then((module) => ({
    default: module.ScenarioComparisonPage,
  })),
);
const ExportPage = lazyPage(() =>
  import("@/pages/ExportPage").then((module) => ({ default: module.ExportPage })),
);
const EinstellungenPage = lazyPage(() =>
  import("@/pages/EinstellungenPage").then((module) => ({ default: module.EinstellungenPage })),
);

function lazyPage<T extends ComponentType<object>>(loader: () => Promise<{ default: T }>) {
  return lazy(loader);
}

function routeElement(Page: ComponentType) {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Page />
    </Suspense>
  );
}

function RouteFallback() {
  return (
    <div className="h-full overflow-y-auto p-4" aria-busy>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
        <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted/70" />
        <div className="h-44 animate-pulse rounded-md bg-muted/60" />
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LayoutShell />,
    children: [
      { index: true, element: routeElement(DashboardPage) },
      { path: routes.projekt, element: routeElement(ProjektPage) },
      { path: routes.projektWizard, element: routeElement(ProjektWizardPage) },
      { path: routes.praezision, element: routeElement(PraezisionPage) },
      { path: routes.bias, element: routeElement(BiasPage) },
      { path: routes.berechnung, element: routeElement(BerechnungPage) },
      { path: routes.rechenweg, element: routeElement(RechenwegPage) },
      { path: routes.validierung, element: routeElement(ValidierungPage) },
      { path: routes.vergleich, element: routeElement(ScenarioComparisonPage) },
      { path: routes.export, element: routeElement(ExportPage) },
      { path: routes.einstellungen, element: routeElement(EinstellungenPage) },
    ],
  },
]);
