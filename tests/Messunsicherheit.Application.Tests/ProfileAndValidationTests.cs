using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

public sealed class ProfileAndValidationTests
{
    [Fact]
    public async Task FileCalculationProfileRepository_LoadsIso113522025Profile()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());

        var profile = await repository.LoadAsync("iso-11352-2025");

        Assert.Equal("iso-11352-2025", profile.Id);
        Assert.Equal(20, profile.MinimumPrecisionReplicates);
        Assert.Contains(profile.Formulas, formula => formula.Id == "bias.residual-standard-uncertainty");
    }

    [Fact]
    public async Task ValidationRunner_ComparesExpectedMetrics()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());
        var useCase = new CalculateUncertaintyUseCase(repository, new UncertaintyCalculator());
        var runner = new ValidationRunner(useCase);

        var results = await runner.RunAsync([
            new ValidationCase
            {
                Id = "synthetic-001",
                Name = "Synthetic validation",
                Project = CreateProject(),
                ExpectedMetrics =
                [
                    new ExpectedMetric
                    {
                        Name = "reportedExpandedUncertainty",
                        Expected = 0.5385,
                        Tolerance = 0.0001,
                        Unit = "mg/L"
                    }
                ]
            }
        ]);

        Assert.True(results.Single().Passed);
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }

    private static UncertaintyProject CreateProject()
    {
        return new UncertaintyProject
        {
            CalculationProfileId = "iso-11352-2025",
            Method = new MeasurementMethod
            {
                MethodName = "Synthetic",
                Parameter = "P",
                Matrix = "Water",
                Unit = "mg/L",
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 100.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "working",
                        Lower = 0.0,
                        Upper = 100.0,
                        Unit = "mg/L",
                        UncertaintyPresentation = UncertaintyPresentation.Relative
                    }
                ]
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Replicates,
                Replicates = [10.0, 10.2, 9.8, 10.0],
                Unit = "mg/L"
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.SingleReference,
                CorrectionMode = BiasCorrectionMode.NoCorrection,
                References =
                [
                    new ReferenceMeasurement
                    {
                        Name = "CRM",
                        ObservedValues = [10.2, 10.1, 10.3],
                        ReferenceValue = 10.0,
                        ReferenceStandardUncertainty = 0.05,
                        Unit = "mg/L"
                    }
                ],
                Unit = "mg/L"
            },
            ResultContext = new ResultContext
            {
                MeasuredValue = 10.15,
                Unit = "mg/L",
                DecimalPlaces = 4
            }
        };
    }
}

