import { InfoTip } from "@/components/InfoTip";
import { useProfileFieldHelp } from "@/shared/hooks/use-profile-field-help";

/**
 * Kontexthilfe-Icon, das Profil-Metadaten ERGAENZEND nutzt: liegt fuer den
 * Feldschluessel ein Engine-Hilfetext vor (profiles:describe), wird dieser
 * gezeigt — sonst der statische Fallback-Text. Damit bleibt die UI ohne
 * Endpunkt voll funktionsfaehig (statische Hilfe als Fallback).
 */
export function ProfileFieldHint({
  fieldKey,
  label,
  fallback,
  className,
}: {
  /** Stabiler Feldschluessel (z. B. "method.unit"). */
  fieldKey: string;
  /** Kurzbeschreibung (Tooltip + aria-label). */
  label: string;
  /** Statischer Hilfetext, falls der Endpunkt fehlt oder den Schluessel nicht kennt. */
  fallback: string;
  className?: string;
}) {
  const { fieldHelp } = useProfileFieldHelp();
  return (
    <InfoTip label={label} className={className}>
      {fieldHelp(fieldKey, fallback)}
    </InfoTip>
  );
}
