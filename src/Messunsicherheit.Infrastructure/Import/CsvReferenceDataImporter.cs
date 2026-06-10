using System.Globalization;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Infrastructure.Import;

public sealed class CsvReferenceDataImporter
{
    public async Task<BiasDataSet> ImportAsync(
        string path,
        BiasCorrectionMode correctionMode,
        CancellationToken cancellationToken = default)
    {
        var lines = await File.ReadAllLinesAsync(path, cancellationToken);
        var references = new List<ReferenceMeasurement>();

        foreach (var line in lines.Skip(1).Where(line => !string.IsNullOrWhiteSpace(line)))
        {
            var columns = line.Split(';');
            if (columns.Length < 5)
            {
                continue;
            }

            references.Add(new ReferenceMeasurement
            {
                Name = columns[0],
                ObservedValues = columns[1]
                    .Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Select(value => double.Parse(value, CultureInfo.InvariantCulture))
                    .ToList(),
                ReferenceValue = double.Parse(columns[2], CultureInfo.InvariantCulture),
                ReferenceStandardUncertainty = double.Parse(columns[3], CultureInfo.InvariantCulture),
                Unit = columns[4]
            });
        }

        return new BiasDataSet
        {
            Mode = references.Count switch
            {
                0 => BiasDataMode.None,
                1 => BiasDataMode.SingleReference,
                _ => BiasDataMode.MultipleReferences
            },
            CorrectionMode = correctionMode,
            References = references,
            Unit = references.FirstOrDefault()?.Unit ?? ""
        };
    }
}

