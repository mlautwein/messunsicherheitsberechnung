import { createBrowserRouter } from "react-router-dom";
import { LayoutShell } from "./layout/LayoutShell";
import { routes } from "./routes";
import {
  DashboardPage,
  ProjektPage,
  ProjektWizardPage,
  PraezisionPage,
  BiasPage,
  BerechnungPage,
  RechenwegPage,
  ValidierungPage,
  ExportPage,
  EinstellungenPage,
} from "@/pages";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LayoutShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: routes.projekt, element: <ProjektPage /> },
      { path: routes.projektWizard, element: <ProjektWizardPage /> },
      { path: routes.praezision, element: <PraezisionPage /> },
      { path: routes.bias, element: <BiasPage /> },
      { path: routes.berechnung, element: <BerechnungPage /> },
      { path: routes.rechenweg, element: <RechenwegPage /> },
      { path: routes.validierung, element: <ValidierungPage /> },
      { path: routes.export, element: <ExportPage /> },
      { path: routes.einstellungen, element: <EinstellungenPage /> },
    ],
  },
]);
