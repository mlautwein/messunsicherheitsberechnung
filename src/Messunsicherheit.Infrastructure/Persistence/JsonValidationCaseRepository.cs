using System.Text.Json;
using Messunsicherheit.Application.Validation;

namespace Messunsicherheit.Infrastructure.Persistence;

public sealed class JsonValidationCaseRepository
{
    public async Task<ValidationTestSuite> LoadSuiteAsync(
        string path,
        CancellationToken cancellationToken = default)
    {
        var json = await File.ReadAllTextAsync(path, cancellationToken);
        if (json.TrimStart().StartsWith("[", StringComparison.Ordinal))
        {
            var cases = JsonSerializer.Deserialize<List<ValidationCase>>(json, JsonSerialization.Options) ?? [];
            return new ValidationTestSuite
            {
                Id = Path.GetFileNameWithoutExtension(path),
                Name = Path.GetFileNameWithoutExtension(path),
                SourceReference = path,
                Cases = cases
            };
        }

        using var document = JsonDocument.Parse(json);
        if (document.RootElement.TryGetProperty("cases", out _))
        {
            return JsonSerializer.Deserialize<ValidationTestSuite>(json, JsonSerialization.Options)
                ?? throw new InvalidOperationException($"Validation suite '{path}' is empty or invalid.");
        }

        var singleCase = JsonSerializer.Deserialize<ValidationCase>(json, JsonSerialization.Options)
            ?? throw new InvalidOperationException($"Validation case '{path}' is empty or invalid.");
        return new ValidationTestSuite
        {
            Id = singleCase.Id,
            Name = singleCase.Name,
            SourceReference = string.IsNullOrWhiteSpace(singleCase.SourceReference)
                ? singleCase.Source
                : singleCase.SourceReference,
            Cases = [singleCase]
        };
    }

    public async Task<IReadOnlyList<ValidationCase>> LoadAsync(
        string path,
        CancellationToken cancellationToken = default)
    {
        var suite = await LoadSuiteAsync(path, cancellationToken);
        return suite.Cases;
    }
}
