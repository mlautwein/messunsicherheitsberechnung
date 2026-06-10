using System.Text.Json;
using Messunsicherheit.Application.Validation;

namespace Messunsicherheit.Infrastructure.Validation;

/// <summary>
/// Laedt alle Referenzvalidierungs-Dateien (*.json) eines Ordners samt Unterordnern
/// (z. B. <c>public/</c> fuer oeffentliche Referenzfaelle), prueft jede gegen das
/// Referenz-Schema und liefert pro Datei ein <see cref="ReferenceSuiteLoad"/>
/// (mit Schemafehlern bei strukturell ungueltigen Dateien).
/// </summary>
public sealed class ReferenceValidationRepository
{
    public async Task<IReadOnlyList<ReferenceSuiteLoad>> LoadAllAsync(
        string directory,
        string schemaPath,
        CancellationToken cancellationToken = default)
    {
        var loads = new List<ReferenceSuiteLoad>();
        if (!Directory.Exists(directory))
        {
            return loads;
        }

        var schemaJson = File.Exists(schemaPath)
            ? await File.ReadAllTextAsync(schemaPath, cancellationToken)
            : null;

        foreach (var file in Directory.EnumerateFiles(directory, "*.json", SearchOption.AllDirectories).OrderBy(path => path, StringComparer.Ordinal))
        {
            var fileName = Path.GetFileName(file);
            var json = await File.ReadAllTextAsync(file, cancellationToken);

            var schemaErrors = schemaJson is null
                ? []
                : ValidationSchemaValidator.Validate(json, schemaJson);

            if (schemaErrors.Count > 0)
            {
                loads.Add(new ReferenceSuiteLoad { FileName = fileName, SchemaErrors = schemaErrors });
                continue;
            }

            try
            {
                var suite = JsonSerializer.Deserialize<ReferenceValidationSuite>(json, JsonSerialization.Options);
                loads.Add(suite is null
                    ? new ReferenceSuiteLoad { FileName = fileName, SchemaErrors = ["Suite ist leer."] }
                    : new ReferenceSuiteLoad { FileName = fileName, Suite = suite });
            }
            catch (JsonException ex)
            {
                loads.Add(new ReferenceSuiteLoad { FileName = fileName, SchemaErrors = [$"Deserialisierung fehlgeschlagen: {ex.Message}"] });
            }
        }

        return loads;
    }
}
