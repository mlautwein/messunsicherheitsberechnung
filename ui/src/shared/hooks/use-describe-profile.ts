/**
 * Profil-Metadaten (profiles:describe) — rein beschreibend, additiv.
 *
 * Liefert Feldhilfen, unterstuetzte Modi, Warncode-Bedeutungen und
 * beschreibende Formel-Metadaten aus der Engine. Die UI nutzt diese Daten
 * ERGAENZEND; statische Texte bleiben Fallback (siehe useProfileFieldHelp).
 *
 * - Inhaltsadressiert ueber die profileId → staleTime Infinity.
 * - Ohne explizite profileId wird das Profil des aktiven Projekts beschrieben,
 *   sonst das Default-Profil.
 * - Fehler (z. B. aeltere Engine ohne Endpunkt) werden NICHT geworfen, sondern
 *   als Query-Fehler gehalten; Aufrufer fallen still auf statische Texte zurueck.
 */
import { useQuery } from "@tanstack/react-query";
import { describeProfile, queryKeys } from "@/api";
import { useProjectStore } from "@/stores/project-store";

/** Default-Profil eines neuen Projekts (vgl. UncertaintyProject in der Domain). */
export const DEFAULT_PROFILE_ID = "iso-11352-2025";

export function useDescribeProfile(profileId?: string) {
  const activeProfileId = useProjectStore((s) => s.project?.calculationProfileId);
  const resolvedId = profileId ?? activeProfileId ?? DEFAULT_PROFILE_ID;

  return useQuery({
    queryKey: queryKeys.describeProfile(resolvedId),
    queryFn: ({ signal }) => describeProfile(resolvedId, { signal }),
    staleTime: Infinity,
    // Nur ein Versuch: fehlt der additive Endpunkt, soll die UI zuegig auf den
    // statischen Fallback umschalten statt zu blockieren.
    retry: 1,
  });
}
