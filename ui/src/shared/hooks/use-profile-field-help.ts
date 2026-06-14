/**
 * Additive Hilfe-Aufloesung aus Profil-Metadaten (profiles:describe).
 *
 * Liefert Resolver, die einen Engine-Hilfetext zurueckgeben, WENN der Endpunkt
 * verfuegbar ist und den Schluessel kennt — andernfalls den uebergebenen
 * statischen Fallback. So bleibt die statische i18n-Hilfe massgeblich und die
 * Engine-Metadaten ergaenzen sie nur (kein Frontend-Parsing von Formeln).
 */
import { useCallback } from "react";
import { useDescribeProfile } from "./use-describe-profile";

export interface ProfileFieldHelp {
  /** Engine-Hilfetext zum Feldschluessel, sonst der statische Fallback. */
  fieldHelp: (key: string, fallback: string) => string;
  /** Engine-Bedeutung zum Warncode, sonst der statische Fallback. */
  warningHelp: (code: string, fallback: string) => string;
  /** True, sobald gueltige Profil-Metadaten vorliegen. */
  hasProfileMetadata: boolean;
}

export function useProfileFieldHelp(profileId?: string): ProfileFieldHelp {
  const { data } = useDescribeProfile(profileId);

  const fieldHelp = useCallback(
    (key: string, fallback: string) => data?.fieldDescriptions?.[key] ?? fallback,
    [data],
  );
  const warningHelp = useCallback(
    (code: string, fallback: string) => data?.warningCodeDescriptions?.[code] ?? fallback,
    [data],
  );

  return { fieldHelp, warningHelp, hasProfileMetadata: Boolean(data) };
}
