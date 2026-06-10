# Hand-Calculated RC Validation Cases

Dieser Ordner enthaelt **interne RC-Validierungsszenarien** mit `dataStatus: "hand-calculated"`.

Zweck: Vor einem Release Candidate muessen alle ausgelieferten Kernpfade mindestens
end-to-end mit **handgerechneten Sollwerten** validiert sein. Diese Faelle schliessen
die RC-Blocker, die mit der einzigen oeffentlichen Referenz (Nordtest TR 537 BOD CRM,
Ordner `../public/`) nicht abgedeckt waren.

Wichtig:

- Dies sind **keine** oeffentlichen Referenzfaelle. Sie sind als `hand-calculated`
  gekennzeichnet und duerfen nicht als oeffentliche Referenz deklariert werden.
- Grundlage ist jeweils ein internes RC-Validierungsszenario, nicht eine publizierte Quelle.
- Eingabedaten, vollstaendiger manueller Rechenweg, Soll-Zwischenwerte, Soll-Endwerte
  und Toleranzen sind in `docs/rc-validation-scenarios.md` dokumentiert.
- Die Sollwerte folgen exakt den Strategien des bestehenden Rechenkerns
  (kein Rechenkern wurde fuer diese Faelle veraendert), gerundet nach Profil
  `iso-11352-2025` (Standardunsicherheit 4 NK, Prozent 2 NK, AwayFromZero).

Enthaltene Faelle:

- `hc-01-bias-correction-residual.json` - Bias-Korrektur / Restunsicherheit (CorrectedResult).
- `hc-02-multiple-reference-bias.json` - Mehrfach-Referenz-Bias (RMS-Bias + gepoolte Korrekturunsicherheit).
- `hc-03-pooled-standard-deviation.json` - Gepoolte Standardabweichung (PooledGroups).
- `hc-04-range-d2-standard-deviation.json` - Spannweiten-/d2-Standardabweichung (Ranges), inkl. Fall mit fehlendem d2-Faktor.
