/**
 * Hand-geschriebene Formular-Schemata (Zod).
 *
 * Sie KOMPONIEREN die generierten Vertragstypen/Enums und ergaenzen
 * UI-Validierung (deutsche Texte, lower<upper, Pflichtfelder). Sie erzwingen
 * NIEMALS fachliche Mindestmengen (z. B. "20 Praezisionswerte") - das sind
 * Domain-Warnungen der Engine, keine Formfehler (siehe docs/15, Abschnitt 5.2).
 *
 * Phase 2.1: nur ein minimales Metadaten-Schema als Platzhalter. Die
 * vollstaendigen Feature-Formschemata folgen mit den jeweiligen Features.
 */
import { z } from "zod";

/** Projekt-Metadaten (Wizard-Schritt 1 / Stammdaten-Kopf). */
export const projectMetaSchema = z.object({
  name: z.string().min(1, "Name ist erforderlich."),
  laboratory: z.string().optional(),
  analyst: z.string().optional(),
});

export type ProjectMetaForm = z.infer<typeof projectMetaSchema>;
