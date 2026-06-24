# Contribution Guidelines

Danke, dass Sie zu diesem Projekt beitragen möchten! Diese Richtlinien helfen uns, eine hohe Code- und Dokumentationsqualität zu gewährleisten.

---

## Code of Conduct

Wir verpflichten uns zu einer respektvollen und konstruktiven Gemeinschaft. Alle Beiträger müssen sich an professionelle Standardstandards halten und werden ermutigt:

- Transparent und sachlich kommunizieren
- Andere Perspektiven respektieren
- Kritisches Feedback konstruktiv annehmen
- Sich auf die Verbesserung des Projekts konzentrieren

---

## Wie kann ich beitragen?

### 1. Bug-Reports

Wenn Sie einen Fehler finden, erstellen Sie bitte ein [Issue](../../issues) mit:

- **Titel**: Prägnante Beschreibung des Problems
- **Umgebung**: Windows-Version, .NET-Version, App-Version
- **Schritte**: Reproduzierende Schritte (wenn möglich)
- **Erwartetes Verhalten**: Was sollte passieren
- **Tatsächliches Verhalten**: Was passiert tatsächlich
- **Logs**: Fehler- oder Stack-Trace-Ausgaben

### 2. Feature-Requests

Für neue Funktionen oder Verbesserungen erstellen Sie bitte ein [Issue](../../issues) mit:

- **Titel**: Kurzbeschreibung des Features
- **Begründung**: Warum ist dies wichtig?
- **Umfang**: Betroffene Komponenten oder Use Cases
- **Akzeptanzkriterien**: Wie wird die Feature als erfolgreich bewertet?

### 3. Code-Beiträge (Pull Requests)

#### Vorbereitung

1. **Forken Sie das Repository** und klonen Sie Ihren Fork lokal
2. **Erstellen Sie einen Feature-Branch** von `main`:
   ```powershell
   git checkout -b feature/ihre-feature-beschreibung
   ```
3. **Stellen Sie sicher, dass Sie die aktuellste Version haben**:
   ```powershell
   git pull origin main
   ```

#### Entwicklung

1. **Folgen Sie den Code-Konventionen** des Projekts:
   - C#: PascalCase für öffentliche Member, `_camelCase` für private Felder
   - Aussagekräftige Variablennamen
   - Kurze, fokussierte Methoden (Single Responsibility Principle)

2. **Schreiben Sie Tests** für alle neuen Funktionen:
   - Unit Tests für geschäftslogische Funktionen
   - Integrationstests für Workflow-Features
   - Sinnvolle Abdeckung für neuen oder geänderten Code

3. **Dokumentation aktualisieren**:
   - Änderungen an öffentlichen APIs dokumentieren
   - Kommentare für komplexe Logik hinzufügen
   - README oder Spezifikation bei Bedarf aktualisieren

4. **Bauen und testen Sie lokal**:
   ```powershell
   dotnet restore Messunsicherheit.sln
   dotnet build Messunsicherheit.sln -c Release
   dotnet test Messunsicherheit.sln
   sh build/check-private-leak.sh
   ```

#### Pull Request

1. **Pushen Sie zu Ihrem Fork**:
   ```powershell
   git push origin feature/ihre-feature-beschreibung
   ```

2. **Erstellen Sie einen Pull Request** mit:
   - **Titel**: Aussagekräftige, prägnante Zusammenfassung
   - **Beschreibung**: Was hat sich geändert und warum?
   - **Links**: Verwandte Issues: `Closes #123`
   - **Checkliste**: Tests grün, Dokumentation aktualisiert, Lint-Fehler behoben

3. **Reagieren Sie auf Review-Kommentare** konstruktiv und zeitnah

---

## Architektur und Design-Prinzipien

Das Projekt folgt einem mehrschichtigen Clean-Architecture-Ansatz:

### Domain Layer (`Messunsicherheit.Domain`)

- **Verantwortung**: Geschäftslogik, Formeln, Validierungsregeln
- **Abhängigkeiten**: Keine (abhängig von nichts)
- **Test-Focus**: Unit Tests auf Geschäftsregeln
- **Stil**: Value Objects, Entities, Aggregates

### Application Layer (`Messunsicherheit.Application`)

- **Verantwortung**: Use Cases, Berichtsbuilder, Validierungsrunner
- **Abhängigkeiten**: Domain; Ports abstrahieren Infrastruktur
- **Test-Focus**: Integrationstests mit gemockten Ports
- **Stil**: Services, Handlers, DTOs

### Infrastructure Layer (`Messunsicherheit.Infrastructure`)

- **Verantwortung**: JSON/SQLite-Persistenz, CSV/PDF-Export
- **Abhängigkeiten**: Application (implementiert Ports)
- **Test-Focus**: Datenspeicherungs- und Export-Tests
- **Stil**: Repositories, Adapter, Factories

### UI Layer (`ui/`)

- **Verantwortung**: React/Tauri-Oberfläche, Navigation, lokale Desktop-Shell
- **Abhängigkeiten**: Engine-API; keine eigene Fachberechnung im Frontend
- **Test-Focus**: Vitest Unit-/Component-Tests und Playwright-E2E
- **Stil**: TypeScript, React, Query-/Store-basierte Zustandsverwaltung

### Design-Prinzipien

- **Single Responsibility**: Jede Klasse hat genau eine Verantwortung
- **Dependency Injection**: Abhängigkeiten werden injiziert, nicht hart codiert
- **Interface Segregation**: Kleine, fokussierte Schnittstellen
- **Testbarkeit**: Code ist leicht zu unit testen
- **Keine stille Fehlerbehandlung**: Fehler werden explizit sichtbar gemacht

---

## Commit-Nachrichten

Folgen Sie dieser Konvention für Commit-Nachrichten:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

- `feat`: Neues Feature
- `fix`: Fehlerbehebung
- `docs`: Dokumentation
- `style`: Code-Format, Linting (keine logischen Änderungen)
- `refactor`: Code-Reorganisation (keine neuen Features, keine Bugfixes)
- `test`: Neue oder geänderte Tests
- `chore`: Abhängigkeitsupdate, Build-Skripte

### Scope

Betroffene Komponente (z. B. `domain`, `application`, `desktop`, `export`)

### Subject

- Prägnant und aussagekräftig (nicht länger als 50 Zeichen)
- Imperativ verwenden: "add" statt "added"
- Erste Buchstabe klein, kein Punkt am Ende

### Body und Footer

Erklären Sie **was** und **warum**, nicht **wie**.

### Beispiele

```
feat(domain): implement bias calculation for multiple references

Adds RMS-based bias aggregation across multiple reference levels,
following Nordtest TR 537 methodology. Stores both observed bias
(mean) and residual uncertainty (from individual corrections).

Closes #42
```

```
fix(export): handle special characters in PDF filenames

Escapes Unicode characters in PDF export paths to prevent
file system errors on non-ASCII names.
```

---

## Testing

### Test-Struktur

```
tests/
├── Messunsicherheit.Domain.Tests/
├── Messunsicherheit.Application.Tests/
└── Messunsicherheit.Engine.Host.Tests/

ui/tests/
├── unit/
├── integration/
└── e2e/
```

### Test-Konventionen

```csharp
[TestClass]
public class BiasCalculationTests
{
    [TestMethod]
    [DataRow(10.5, 0.0, 10.5)] // Arrange: input1, input2, expected
    public void CalculateBias_WithValidInput_ReturnsExpectedValue(
        double value, double reference, double expected)
    {
        // Arrange
        var calculator = new BiasCalculator();
        
        // Act
        var result = calculator.Calculate(value, reference);
        
        // Assert
        Assert.AreEqual(expected, result, 0.001);
    }
}
```

### Test-Checkliste

- [ ] Alle neuen öffentlichen Methoden haben Unit Tests
- [ ] Tests decken Happy Path und Edge Cases ab
- [ ] Fehlerfälle werden getestet
- [ ] Test-Namen sind aussagekräftig
- [ ] Tests sind unabhängig (keine Reihenfolge-Abhängigkeiten)
- [ ] Alle Tests sind grün: `dotnet test Messunsicherheit.sln`

---

## Dokumentation

### Inline-Kommentare

Schreiben Sie Kommentare für **warum**, nicht **was**:

```csharp
// ❌ Schlecht: Gibt nur wieder, was der Code sagt
i++; // i inkrementieren

// ✅ Gut: Erklärt die Absicht
// Nächster Validierungsfall im Suite-Set prüfen
i++;
```

### XML-Dokumentation

Alle öffentlichen APIs sollten dokumentiert werden:

```csharp
/// <summary>
/// Berechnet die kombinierte Standardunsicherheit aus präzisions-,
/// bias- und zusatzkomponenten.
/// </summary>
/// <param name="precisionUncertainty">Präzisionsanteil in der Einheit des Ergebnisses</param>
/// <param name="biasUncertainty">Biasanteil in der Einheit des Ergebnisses</param>
/// <param name="additionalComponents">Liste der Zusatzkomponenten</param>
/// <returns>Kombinierte Standardunsicherheit</returns>
/// <exception cref="ArgumentException">Wenn eine Komponente negativ ist</exception>
public double CalculateCombinedUncertainty(
    double precisionUncertainty,
    double biasUncertainty,
    IEnumerable<AdditionalComponent> additionalComponents);
```

### README und Spezifikation

Halten Sie folgende Dateien aktuell:

- `README.md`: Projektübersicht und Getting Started
- `docs/10-vollstaendige-spezifikation.md`: Detaillierte Anforderungen und Algorithmen
- `docs/11-roadmap-gum-modul.md`: GUM-/Monte-Carlo-Historie und weiterführende Planung

---

## Code Review

### Für Reviewer

- **Sei respektvoll**: Konstruktive Kritik, nicht persönliche Angreifungen
- **Prüfe die Logik**: Ist der Algorithmus korrekt? Sind Edge Cases abgedeckt?
- **Prüfe das Design**: Folgt der Code den Architektur-Prinzipien?
- **Prüfe die Tests**: Sind die Tests aussagekräftig und vollständig?
- **Prüfe die Dokumentation**: Ist alles dokumentiert und verständlich?

### Für Beiträger

- **Antworte auf Kommentare**: Erkläre deine Entscheidungen
- **Fordern Sie Klarstellung an**: Wenn ein Kommentar unklar ist
- **Machen Sie Änderungen**: Nehmen Sie das Feedback ernst
- **Danken Sie**: Das Review ist ein Geschenk

---

## Lizenz

Durch die Einreichung eines Pull Requests erklären Sie sich damit einverstanden, dass Ihr Code unter der [Apache-2.0-Lizenz](LICENSE) lizenziert ist.

---

## Fragen?

Erstellen Sie ein [GitHub Issue](../../issues) mit dem Label `question` oder kontaktieren Sie den Projektmaintainer.

Danke für Ihren Beitrag! 🎉
