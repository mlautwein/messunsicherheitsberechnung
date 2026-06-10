using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure.Import;
using Messunsicherheit.Infrastructure.Persistence;

namespace Messunsicherheit.Application.Tests;

public sealed class ImportTests
{
    [Fact]
    public async Task CsvPrecisionImporter_ReadsReplicateValues()
    {
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.csv");
        await File.WriteAllTextAsync(path, "value\n10.0\n10.2\n9.8\n10.0\n");

        var data = await new CsvPrecisionDataImporter().ImportReplicatesAsync(path, "mg/L");

        Assert.Equal(PrecisionDataMode.Replicates, data.Mode);
        Assert.Equal(new[] { 10.0, 10.2, 9.8, 10.0 }, data.Replicates);
        Assert.Equal("mg/L", data.Unit);
    }

    [Fact]
    public async Task CsvReferenceImporter_ReadsReferenceMeasurements()
    {
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.csv");
        await File.WriteAllTextAsync(path, "name;observed;reference;uRef;unit\nCRM;10.2|10.1|10.3;10.0;0.05;mg/L\n");

        var data = await new CsvReferenceDataImporter().ImportAsync(path, BiasCorrectionMode.NoCorrection);

        var reference = Assert.Single(data.References);
        Assert.Equal(BiasDataMode.SingleReference, data.Mode);
        Assert.Equal(new[] { 10.2, 10.1, 10.3 }, reference.ObservedValues);
        Assert.Equal(10.0, reference.ReferenceValue);
        Assert.Equal(0.05, reference.ReferenceStandardUncertainty);
    }

    [Fact]
    public async Task JsonProjectRepository_RoundTripsProject()
    {
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.json");
        var project = new UncertaintyProject
        {
            Name = "Import roundtrip",
            CalculationProfileId = "iso-11352-2025",
            Method = new MeasurementMethod { MethodName = "Method", Unit = "mg/L" },
            ResultContext = new ResultContext { MeasuredValue = 1.23, Unit = "mg/L", DecimalPlaces = 2 }
        };

        var repository = new JsonProjectRepository();
        await repository.SaveAsync(path, project);
        var loaded = await repository.LoadAsync(path);

        Assert.Equal(project.Name, loaded.Name);
        Assert.Equal(project.ResultContext.MeasuredValue, loaded.ResultContext.MeasuredValue);
    }

    [Fact]
    public async Task JsonValidationCaseRepository_LoadsSuiteFormat()
    {
        var suite = await new JsonValidationCaseRepository().LoadSuiteAsync(GetValidationSuitePath());

        Assert.Equal("dummy-suite-001", suite.Id);
        Assert.NotEmpty(suite.Cases);
        Assert.NotEmpty(suite.Cases[0].ExpectedIntermediateResults);
        Assert.NotEmpty(suite.Cases[0].ExpectedFinalResults);
    }

    private static string GetValidationSuitePath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/validation/dummy-validation-suite.json"));
    }
}
