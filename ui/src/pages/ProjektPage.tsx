import { FolderCog } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";

export function ProjektPage() {
  return (
    <div>
      <PageHeader title="Projekt" subtitle="Stammdaten, Methode, Profil und Projekt-Metadaten." />
      <EmptyState
        icon={FolderCog}
        title="Stammdaten-Formular folgt"
        description="Methoden-/Profilformular und Projekt-IO werden im project-Feature umgesetzt (Phase 2.2)."
      />
    </div>
  );
}
