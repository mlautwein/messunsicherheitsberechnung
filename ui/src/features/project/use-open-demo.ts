/**
 * „Demo öffnen" mit einem Klick (docs/17 §4.5, Teil C2).
 * Lädt das synthetische Template in den Projektentwurf; die Berechnung läuft
 * anschließend echt über die Engine — es gibt keine vorgetäuschten Ergebnisse.
 */
import { useNavigate } from "react-router-dom";
import { routes } from "@/app/routes";
import { useProjectStore } from "@/stores/project-store";
import { useUiStore } from "@/stores/ui-store";
import { createProjectFromTemplate, DEMO_TEMPLATE_ID } from "./project-templates";

export function useOpenDemoProject() {
  const createProject = useProjectStore((s) => s.createProject);
  const markFirstRunSeen = useUiStore((s) => s.markFirstRunSeen);
  const navigate = useNavigate();

  return () => {
    const draft = createProjectFromTemplate(DEMO_TEMPLATE_ID);
    createProject(draft.project, draft.uiMetadata);
    markFirstRunSeen();
    navigate(routes.dashboard);
  };
}
