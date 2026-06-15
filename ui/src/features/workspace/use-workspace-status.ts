/**
 * Selektor-Hook fuer den Workspace-Status (docs/20). Liest ausschliesslich den
 * project-store und leitet den Status rein ab.
 */
import { useProjectStore } from "@/stores/project-store";
import { getWorkspaceStatus, type WorkspaceStatus } from "./workspace-status";

export function useWorkspaceStatus(): WorkspaceStatus {
  return useProjectStore((s) =>
    getWorkspaceStatus({
      hasProject: s.project !== null,
      path: s.path,
      isDirty: s.isDirty,
      isDemo: s.uiMetadata.dataProvenance === "synthetic",
    }),
  );
}
