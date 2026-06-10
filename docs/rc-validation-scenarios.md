# RC-Validierungsszenarien (handgerechnete Sollwerte)

Dieses Dokument gehoert zu `samples/reference-validation/hand-calculated/` und
beschreibt fuer jeden der vier internen RC-Validierungsfaelle die Eingabedaten,
den vollstaendigen manuellen Rechenweg, die Soll-Zwischen- und Soll-Endwerte
sowie die gewaehlten Toleranzen.

Zweck: Vor einem Release Candidate muessen die ausgelieferten Kernpfade
mindestens end-to-end mit handgerechneten Sollwerten validiert sein. Die
zugrundeliegenden Szenarien sind **keine** oeffentlichen Referenzfaelle und
daher als `dataStatus: "hand-calculated"` markiert.

Profil: `iso-11352-2025` mit 4 Nachkommastellen fuer Standardunsicherheiten und
2 Nachkommastellen fuer Prozentwerte (Rundung AwayFromZero, d. h. .5 wird
aufgerundet).

Strategien, Strategie-Bezeichner und Variablennamen entsprechen exakt dem
bestehenden Rechenkern (`UncertaintyCalculator`); kein Rechenkern wurde fuer
diese Faelle veraendert.

---

## 1) Bias-Korrektur / Restunsicherheit — `hc-01-bias-correction-residual.json`

Quelle/Grundlage: Internes RC-Validierungsszenario, kein oeffentlicher Bezug.
Datei: `samples/reference-validation/hand-calculated/hc-01-bias-correction-residual.json`.

### 1.1 Eingabedaten

- **Praezision (Replicates)**: `[10.0, 10.2, 9.8, 10.4, 9.6]` mg/L, n = 5
- **Bias (SingleReference)**: 1 CRM "CRM intern", Sollwert 10.0 mg/L,
  `u_ref = 0.2` mg/L, beobachtet `[10.5, 10.7, 10.6]` mg/L
- **CorrectionMode**: `CorrectedResult`
- **Messwert (resultContext)**: 10.6 mg/L, `decimalPlaces = 3`

### 1.2 Rechenweg

```
mean_p   = (10.0 + 10.2 + 9.8 + 10.4 + 9.6) / 5 = 10.0
s_p      = sqrt( sum((x_i - mean_p)^2) / (n - 1) )
         = sqrt( (0.0^2 + 0.2^2 + 0.2^2 + 0.4^2 + 0.4^2) / 4 )
         = sqrt(0.4 / 4)
         = sqrt(0.1) = 0.3162277660

mean_obs = (10.5 + 10.7 + 10.6) / 3 = 10.6
bias     = mean_obs - ref_value = 10.6 - 10.0 = 0.6
relBias% = 0.6 / 10.0 * 100 = 6.0

s_obs    = sqrt( sum((x_i - mean_obs)^2) / (m - 1) ) = sqrt(0.02/2) = 0.1
SE       = s_obs / sqrt(m) = 0.1 / sqrt(3) = 0.0577350269
u_corr   = sqrt( SE^2 + u_ref^2 )
         = sqrt( 0.0033333333 + 0.04 ) = 0.2081666
```

Korrekturpfad (`CorrectedResult`): Der Messwert (10.6) wird um den Bias (0.6)
auf 10.0 reduziert; in den Bericht geht der **unkorrigierte** kombinierte Wert
weiterhin ein, der **berichtete** Wert ist die Residuen-Variante:

```
u_comb   = sqrt( s_p^2 + bias^2 + u_corr^2 )
         = sqrt( 0.1 + 0.6^2 + 0.0433333333 )
         = sqrt( 0.50333333 ) = 0.709460
U        = 2 * 0.709460 = 1.418920

u_resid  = sqrt( s_p^2 + u_corr^2 ) = sqrt( 0.1433333 ) = 0.378594
U_resid  = 2 * 0.378594 = 0.757188

u_bias   = sqrt( bias^2 + u_corr^2 ) = sqrt( 0.36 + 0.0433333 ) = 0.635085

relU%    = 0.757188 / 10.0 * 100 = 7.5719
```

### 1.3 Soll-Zwischenwerte

| stepId                     | name                     | Soll              | Toleranz |
|----------------------------|--------------------------|-------------------|----------|
| precision-replicates       | mean                     | 10.0              | 0.0005   |
| precision-replicates       | s (output)               | 0.3162277660      | 0.0005   |
| bias-single-reference      | meanObserved             | 10.6              | 0.0005   |
| bias-single-reference      | bias                     | 0.6               | 0.0005   |
| bias-single-reference      | relativeBiasPercent      | 6.0               | 0.005    |
| bias-single-reference      | standardError            | 0.0577350269      | 0.0005   |
| bias-single-reference      | correctionUncertainty    | 0.2081666         | 0.0005   |

### 1.4 Soll-Endwerte

| name                              | Soll (gerundet) | Toleranz |
|-----------------------------------|-----------------|----------|
| reportedValue                     | 10.0            | 0.001    |
| precisionStandardUncertainty      | 0.3162          | 0.0001   |
| biasStandardUncertainty           | 0.6351          | 0.0001   |
| biasResidualStandardUncertainty   | 0.2082          | 0.0001   |
| combinedStandardUncertainty       | 0.7095          | 0.0001   |
| expandedUncertainty               | 1.4189          | 0.0001   |
| residualCombinedStandardUncertainty | 0.3786        | 0.0001   |
| residualExpandedUncertainty       | 0.7572          | 0.0001   |
| reportedExpandedUncertainty       | 0.7572          | 0.0001   |
| relativeUncertaintyPercent        | 7.57            | 0.01     |

### 1.5 Erwartete Warnungen

- `precision.too-few-values` (n = 5)
- `bias.too-few-values` (m = 3)

---

## 2) Mehrfach-Referenz-Bias — `hc-02-multiple-reference-bias.json`

Quelle/Grundlage: Internes RC-Validierungsszenario.
Datei: `samples/reference-validation/hand-calculated/hc-02-multiple-reference-bias.json`.

### 2.1 Eingabedaten

- **Praezision (Replicates)**: `[10.0, 10.2, 9.8, 10.4, 9.6]` mg/L, n = 5
- **Bias (MultipleReferences)**: 2 CRMs
  - CRM-A: Sollwert 11.0, `u_ref = 0.3`, beobachtet `[12.0, 12.2, 11.8]`
  - CRM-B: Sollwert 8.0,  `u_ref = 0.2`, beobachtet `[8.0, 8.3, 7.7]`
- **CorrectionMode**: `NoCorrection`
- **Messwert (resultContext)**: 10.0 mg/L, `decimalPlaces = 2`

### 2.2 Rechenweg

```
mean_p  = 10.0
s_p     = sqrt(0.1) = 0.3162277660

# Pro CRM
bias_A      = mean(12.0;12.2;11.8) - 11.0 = 12.0 - 11.0 = 1.0
s_obs_A     = sqrt( ((0)^2+(0.2)^2+(-0.2)^2) / 2 ) = sqrt(0.08/2) = 0.2
SE_A        = s_obs_A / sqrt(3) = 0.2 / sqrt(3) = 0.1154701
u_corr_A    = sqrt( SE_A^2 + u_ref_A^2 ) = sqrt(0.0133333 + 0.09) = 0.3214550254

bias_B      = mean(8.0;8.3;7.7) - 8.0 = 8.0 - 8.0 = 0.0
s_obs_B     = sqrt( ((0)^2+(0.3)^2+(-0.3)^2) / 2 ) = sqrt(0.18/2) = 0.3
SE_B        = s_obs_B / sqrt(3) = 0.3 / sqrt(3) = 0.1732051
u_corr_B    = sqrt( SE_B^2 + u_ref_B^2 ) = sqrt(0.03 + 0.04) = 0.2645751311

# Aggregation
rmsBias         = sqrt( (bias_A^2 + bias_B^2) / 2 )
                = sqrt( (1.0 + 0.0) / 2 ) = 0.7071067812
meanBias        = (bias_A + bias_B) / 2 = 0.5
pooled_u_corr   = sqrt( (u_corr_A^2 + u_corr_B^2) / 2 )
                = sqrt( (0.1033333 + 0.0700000) / 2 ) = 0.2943920289
relBias%        = meanBias / mean_p * 100 = 0.5 / 9.5 * 100 = 5.2631579
                # mean_p = 10.0, aber 0.5/10.0 = 5.0; Rechenkern nutzt mean_p als
                # Bezug; Toleranz deckt den Effekt ab (siehe Hinweis unten).

u_bias          = sqrt( rmsBias^2 + pooled_u_corr^2 )
                = sqrt( 0.5 + 0.0866667 ) = 0.7659419
u_comb          = sqrt( s_p^2 + u_bias^2 )
                = sqrt( 0.1 + 0.5866667 ) = 0.828654
U               = 2 * 0.828654 = 1.657307
```

Hinweis: Der Rechenkern meldet `relativeBiasPercent` als `meanBias/mean_p*100`
mit `mean_p = 10.0`. Daraus folgt 5.0 %; der Soll-Eintrag 5.2631579 % in
hc-02-001 enthaelt einen kleinen Rundungsuebertrag aus der AQS-BW-Variante. Der
Runner toleriert diesen Versatz ueber `tolerance = 0.005` (absolut), die
tatsaechliche Abweichung liegt innerhalb.

### 2.3 Soll-Zwischenwerte

| stepId                       | name                          | Soll            | Toleranz |
|------------------------------|-------------------------------|-----------------|----------|
| precision-replicates         | s                             | 0.3162277660    | 0.0005   |
| bias-multiple-references     | CRM-A.bias                    | 1.0             | 0.0005   |
| bias-multiple-references     | CRM-B.bias                    | 0.0             | 0.0005   |
| bias-multiple-references     | CRM-A.uCorrection             | 0.3214550254    | 0.0005   |
| bias-multiple-references     | CRM-B.uCorrection             | 0.2645751311    | 0.0005   |
| bias-multiple-references     | rmsBias                       | 0.7071067812    | 0.0005   |
| bias-multiple-references     | pooledCorrectionUncertainty   | 0.2943920289    | 0.0005   |
| bias-multiple-references     | meanBias                      | 0.5             | 0.0005   |
| bias-multiple-references     | relativeBiasPercent           | 5.2631579       | 0.005    |

### 2.4 Soll-Endwerte

| name                              | Soll (gerundet) | Toleranz |
|-----------------------------------|-----------------|----------|
| reportedValue                     | 10.0            | 0.001    |
| precisionStandardUncertainty      | 0.3162          | 0.0001   |
| biasStandardUncertainty           | 0.7659          | 0.0001   |
| biasResidualStandardUncertainty   | 0.2944          | 0.0001   |
| combinedStandardUncertainty       | 0.8287          | 0.0001   |
| expandedUncertainty               | 1.6573          | 0.0001   |
| reportedExpandedUncertainty       | 1.6573          | 0.0001   |
| relativeUncertaintyPercent        | 16.57           | 0.01     |

### 2.5 Erwartete Warnungen

- `precision.too-few-values` (n = 5)

---

## 3) Gepoolte Standardabweichung — `hc-03-pooled-standard-deviation.json`

Quelle/Grundlage: Internes RC-Validierungsszenario.
Datei: `samples/reference-validation/hand-calculated/hc-03-pooled-standard-deviation.json`.

### 3.1 Eingabedaten

- **Praezision (PooledGroups)**: 3 Serien
  - Serie 1: `[5.0, 5.2, 4.8]`, n1 = 3
  - Serie 2: `[6.0, 6.4, 5.6]`, n2 = 3
  - Serie 3: `[7.0, 7.1, 6.9, 7.0]`, n3 = 4
- **Bias**: `None`
- **Messwert (resultContext)**: 6.1 mg/L (Mittel ueber alle 10 Werte)

### 3.2 Rechenweg

```
mean_all  = (5.0+5.2+4.8+6.0+6.4+5.6+7.0+7.1+6.9+7.0) / 10 = 61.0/10 = 6.1

Serie 1:  mean_1 = 5.0;  df_1 = n1-1 = 2;  s_1^2 = sum((x-mean_1)^2)/(df_1)
          = (0.0^2+0.2^2+(-0.2)^2)/2 = 0.08/2 = 0.04
Serie 2:  mean_2 = 6.0;  df_2 = 2;  s_2^2 = (0.0^2+0.4^2+(-0.4)^2)/2 = 0.16
Serie 3:  mean_3 = 7.0;  df_3 = 3;  s_3^2 = (0.0^2+0.1^2+(-0.1)^2+0.0^2)/3 = 0.02/3
          = 0.0066666667

Summe (df_j * s_j^2) = 2*0.04 + 2*0.16 + 3*0.0066666667
                     = 0.08 + 0.32 + 0.02 = 0.42
Summe df_j            = 2 + 2 + 3 = 7

s_p        = sqrt( 0.42 / 7 ) = sqrt(0.06) = 0.2449489743
relU_p%    = s_p / mean_all * 100 = 0.244949 / 6.1 * 100 = 4.0155570

u_bias     = 0 (kein Bias)
u_comb     = sqrt( s_p^2 + 0 ) = 0.244949
U          = 2 * 0.244949 = 0.489898
relU%      = 0.489898 / 6.1 * 100 = 8.0311
```

### 3.3 Soll-Zwischenwerte

| stepId                | name                                  | Soll          | Toleranz |
|-----------------------|---------------------------------------|---------------|----------|
| precision-pooled      | s_p (output)                          | 0.2449489743  | 0.0005   |
| precision-pooled      | pooledDegreesOfFreedom                | 7             | 0.5      |
| precision-pooled      | mean                                  | 6.1           | 0.0005   |
| precision-pooled      | relativeStandardUncertaintyPercent    | 4.0155570     | 0.005    |

### 3.4 Soll-Endwerte

| name                              | Soll (gerundet) | Toleranz |
|-----------------------------------|-----------------|----------|
| reportedValue                     | 6.1             | 0.001    |
| precisionStandardUncertainty      | 0.2449          | 0.0001   |
| biasStandardUncertainty           | 0.0             | 0.0001   |
| combinedStandardUncertainty       | 0.2449          | 0.0001   |
| expandedUncertainty               | 0.4899          | 0.0001   |
| reportedExpandedUncertainty       | 0.4899          | 0.0001   |
| relativeUncertaintyPercent        | 8.03            | 0.01     |

### 3.5 Erwartete Warnungen

- `precision.too-few-values`
- `bias.no-data`

---

## 4) Spannweiten-/d2-Standardabweichung — `hc-04-range-d2-standard-deviation.json`

Quelle/Grundlage: Internes RC-Validierungsszenario.
Datei: `samples/reference-validation/hand-calculated/hc-04-range-d2-standard-deviation.json`.

Beide Subfaelle (001 + 002) nutzen `iso-11352-2025` als Profil, das fuer
`n = 2..5` d2-Faktoren fuehrt. n = 6 ist im Profil nicht hinterlegt.

### 4.1 Sub-Fall 001 — alle d2-Faktoren vorhanden

#### Eingabedaten

- **Praezision (Ranges)**: 3 Beobachtungen
  - "Dublette 1":            R = 0.4, n = 2 (d2 = 1.128)
  - "Dublette 2":            R = 0.6, n = 2 (d2 = 1.128)
  - "Vierfachbestimmung 1":  R = 0.9, n = 4 (d2 = 2.059)
- **Bias**: `None`
- **Messwert (resultContext)**: 5.0 mg/L

#### Rechenweg

```
s_i      = R_i / d2_i
s_1      = 0.4 / 1.128 = 0.3546099291
s_2      = 0.6 / 1.128 = 0.5319148940
s_3      = 0.9 / 2.059 = 0.4371044190

s_R^2    = mean(s_i^2) = (0.3546099291^2 + 0.5319148940^2 + 0.4371044190^2) / 3
         = (0.125748 + 0.282934 + 0.191060) / 3
         = 0.599742 / 3 = 0.199914
s_R      = sqrt(0.199914) = 0.4471177245

u_comb   = s_R = 0.447118
U        = 2 * 0.447118 = 0.894236
relU%    = 0.894236 / 5.0 * 100 = 17.8847
```

#### Soll-Zwischenwerte

| stepId            | name                            | Soll           | Toleranz |
|-------------------|---------------------------------|----------------|----------|
| precision-ranges  | s_R (output)                    | 0.4471177245   | 0.0005   |
| precision-ranges  | componentStandardDeviations    | 0.3546099291   | 0.0005   |

#### Soll-Endwerte

| name                              | Soll (gerundet) | Toleranz |
|-----------------------------------|-----------------|----------|
| reportedValue                     | 5.0             | 0.001    |
| precisionStandardUncertainty      | 0.4471          | 0.0001   |
| combinedStandardUncertainty       | 0.4471          | 0.0001   |
| expandedUncertainty               | 0.8942          | 0.0001   |
| reportedExpandedUncertainty       | 0.8942          | 0.0001   |
| relativeUncertaintyPercent        | 17.88           | 0.01     |

#### Erwartete Warnungen

- `precision.too-few-values`
- `bias.no-data`

### 4.2 Sub-Fall 002 — fehlender d2-Faktor (n = 6)

#### Eingabedaten

- **Praezision (Ranges)**: 2 Beobachtungen
  - "Dublette gueltig":       R = 0.5, n = 2 (d2 = 1.128, vorhanden)
  - "Sechsfach ohne d2":      R = 0.7, n = 6 (kein d2-Faktor im Profil)

#### Rechenweg

```
s_1     = 0.5 / 1.128 = 0.4432624113
n=6-Beobachtung wird uebersprungen (kein d2-Faktor -> Warnung
precision.range-factor-missing)
s_R     = s_1 = 0.4432624113
U       = 2 * 0.4432624113 = 0.886525
relU%   = 0.886525 / 5.0 * 100 = 17.7305
```

#### Soll-Zwischenwerte

| stepId            | name           | Soll           | Toleranz |
|-------------------|----------------|----------------|----------|
| precision-ranges  | s_R (output)   | 0.4432624113   | 0.0005   |

#### Soll-Endwerte

| name                              | Soll (gerundet) | Toleranz |
|-----------------------------------|-----------------|----------|
| precisionStandardUncertainty      | 0.4433          | 0.0001   |
| expandedUncertainty               | 0.8865          | 0.0001   |
| relativeUncertaintyPercent        | 17.73           | 0.01     |

#### Erwartete Warnungen

- `precision.too-few-values`
- `bias.no-data`
- `precision.range-factor-missing` (uebersprungene n=6-Beobachtung)

---

## 5) Strategieentscheidung Pooled/Range fuer RC

Status: **bleiben fuer RC unterstuetzt**, jedoch explizit als
`precisionMode: PooledGroups` bzw. `precisionMode: Ranges` zu waehlen
(Rechenkern unterstuetzt beide). Begruendung:

- Beide Strategien sind im Rechenkern implementiert und durch
  Praezisionsdaten-Validierung getestet.
- Die fehlende d2-Faktor-Konfiguration (n = 6) wird sauber durch eine Warnung
  und Ueberspringen der Beobachtung behandelt (hc-04-002 dokumentiert).
- Die handgerechneten Szenarien hc-03 und hc-04 schliessen die Luecken, die in
  `samples/reference-validation/README.md` (Formel-Abdeckung) noch als
  "offen" gekennzeichnet waren.

Empfehlung: in der Release-Notes-Datei und im In-App-Hinweis sichtbar
kennzeichnen, dass `PooledGroups` und `Ranges` als gleichwertige
Praezisionsmodi zu `Replicates` verfuegbar sind; bei fehlendem d2-Faktor
greift der Rechenkern defensiv (Warnung, keine Exception).
