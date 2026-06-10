using System.Globalization;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Infrastructure.Import;

public sealed class CsvPrecisionDataImporter
{
    public async Task<PrecisionDataSet> ImportReplicatesAsync(
        string path,
        string unit,
        CancellationToken cancellationToken = default)
    {
        var lines = await File.ReadAllLinesAsync(path, cancellationToken);
        var values = lines
            .Skip(1)
            .Select(line => line.Split(';', ',').FirstOrDefault())
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .Select(value => double.Parse(value!, CultureInfo.InvariantCulture))
            .ToList();

        return new PrecisionDataSet
        {
            Mode = PrecisionDataMode.Replicates,
            Replicates = values,
            Unit = unit
        };
    }
}

