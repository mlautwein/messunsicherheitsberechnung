using System.Text.Json;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Domain.Formulas;

namespace Messunsicherheit.Infrastructure.FormulaLibrary;

public sealed class FileCalculationProfileRepository : ICalculationProfileRepository
{
    private readonly string _formulaDirectory;

    public FileCalculationProfileRepository(string formulaDirectory)
    {
        _formulaDirectory = formulaDirectory;
    }

    public async Task<CalculationProfile> LoadAsync(string profileId, CancellationToken cancellationToken = default)
    {
        var path = Path.Combine(_formulaDirectory, $"{profileId}.json");
        if (!File.Exists(path))
        {
            throw new FileNotFoundException($"Calculation profile '{profileId}' was not found.", path);
        }

        await using var stream = File.OpenRead(path);
        var profile = await JsonSerializer.DeserializeAsync<CalculationProfile>(
            stream,
            JsonSerialization.Options,
            cancellationToken);

        return profile ?? throw new InvalidOperationException($"Calculation profile '{profileId}' is empty or invalid.");
    }
}

