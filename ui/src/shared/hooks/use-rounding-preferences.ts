/**
 * Liest die Rundungs-/Anzeigeeinstellungen aus dem settings-store als
 * `RoundingPreferences` für den zentralen RoundingService (docs/21).
 */
import { useShallow } from "zustand/react/shallow";
import { useSettingsStore } from "@/stores/settings-store";
import type { RoundingPreferences } from "@/shared/lib/rounding";

export function useRoundingPreferences(): RoundingPreferences {
  return useSettingsStore(
    useShallow((s) => ({ mode: s.roundingMode, decimals: s.roundingDecimals })),
  );
}
