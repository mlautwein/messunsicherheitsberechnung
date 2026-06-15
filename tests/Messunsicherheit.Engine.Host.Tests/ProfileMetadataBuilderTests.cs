using System.Text.Json;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Einheitstests fuer <see cref="ProfileMetadataBuilder"/>: die beschreibenden
/// Profil-Metadaten werden korrekt aus dem geladenen Profil abgeleitet
/// (ohne Berechnung, ohne Formelinterpretation) und sind serialisierbar.
/// </summary>
public sealed class ProfileMetadataBuilderTests
{
    private static async Task<Domain.Formulas.CalculationProfile> LoadProfileAsync() =>
        await new FileCalculationProfileRepository(EngineApiPaths.FormulaDir)
            .LoadAsync("iso-11352-2025");

    [Fact]
    public async Task Build_DerivesCoreMetadataFromProfile()
    {
        var profile = await LoadProfileAsync();

        var meta = ProfileMetadataBuilder.Build(profile);

        Assert.Equal(profile.Id, meta.ProfileId);
        Assert.Equal(profile.DisplayName, meta.ProfileName);
        Assert.Equal("2025.1", meta.Version);
        Assert.Equal(UncertaintyMethodKind.TopDown, meta.MethodKind);
        Assert.Equal(profile.Formulas.Count, meta.FormulaMetadata.Count);
        Assert.NotEmpty(meta.RequiredInputs);
        Assert.NotEmpty(meta.OptionalInputs);
    }

    [Fact]
    public async Task Build_SupportedModesMirrorDomainEnums()
    {
        var profile = await LoadProfileAsync();

        var meta = ProfileMetadataBuilder.Build(profile);

        Assert.Equal(Enum.GetNames<PrecisionDataMode>(), meta.SupportedPrecisionModes);
        Assert.Equal(Enum.GetNames<BiasDataMode>(), meta.SupportedBiasModes);
        Assert.Equal(Enum.GetNames<BiasCorrectionMode>(), meta.SupportedCorrectionModes);
    }

    [Fact]
    public async Task Build_FormulaMetadataIsDescriptiveCopyOfProfile()
    {
        var profile = await LoadProfileAsync();

        var meta = ProfileMetadataBuilder.Build(profile);

        var first = profile.Formulas[0];
        var described = meta.FormulaMetadata[0];
        Assert.Equal(first.Id, described.Id);
        Assert.Equal(first.Expression, described.Expression);
        Assert.Equal(first.Inputs.Count, described.Inputs.Count);
        Assert.Equal(first.Outputs.Count, described.Outputs.Count);
    }

    [Fact]
    public async Task Build_FieldAndWarningDescriptionsCoverKnownKeys()
    {
        var profile = await LoadProfileAsync();

        var meta = ProfileMetadataBuilder.Build(profile);

        Assert.True(meta.FieldDescriptions.ContainsKey("precisionData"));
        Assert.Contains("k = 2", meta.FieldDescriptions["coverageFactor"]);
        Assert.True(meta.WarningCodeDescriptions.ContainsKey("precision.too-few-values"));
        Assert.True(meta.WarningCodeDescriptions.ContainsKey("limit.inside-uncertainty-interval"));
    }

    [Fact]
    public async Task Build_ExposesGumPreparationMetadata_AsDescriptiveOnly()
    {
        var profile = await LoadProfileAsync();

        var meta = ProfileMetadataBuilder.Build(profile);

        // Methodenarten und Verteilungskatalog werden additiv beschrieben.
        Assert.Equal(Enum.GetValues<UncertaintyMethodKind>(), meta.SupportedMethodKinds);
        Assert.Contains("Normal", meta.SupportedDistributions);
        Assert.Contains("Rectangular", meta.SupportedDistributions);

        // GUM-Welle 1: Erfassung/Vertrag wird beschrieben (keine Berechnung).
        Assert.True(meta.SupportsMeasurementModel);
        Assert.True(meta.SupportsCorrelations);
        Assert.True(meta.SupportsMonteCarlo);

        // Sinnvolle MC-Default-Startwerte als reine Metadaten.
        Assert.True(meta.DefaultMonteCarloSettings.Runs > 0);
        Assert.InRange(meta.DefaultMonteCarloSettings.CoverageProbability, 0.0, 1.0);

        // Inline-Hilfe deckt zentrale Messmodell-Felder ab.
        Assert.True(meta.DistributionDescriptions.ContainsKey("Normal"));
        Assert.True(meta.MeasurementModelFieldDescriptions.ContainsKey("equation"));
        Assert.True(meta.MeasurementModelFieldDescriptions.ContainsKey("uncertaintyType"));
    }

    [Fact]
    public async Task Build_ResultSerializesWithinEnvelope()
    {
        var profile = await LoadProfileAsync();

        var response = EngineResponse<DescribeProfileResponse>.Ok(ProfileMetadataBuilder.Build(profile));
        var json = JsonSerializer.Serialize(response, EngineSerialization.Options);

        using var doc = JsonDocument.Parse(json);
        var result = doc.RootElement.GetProperty("result");
        Assert.Equal("iso-11352-2025", result.GetProperty("profileId").GetString());
        // Enum als String (JsonStringEnumConverter), Map-Schluessel unveraendert.
        Assert.Equal("TopDown", result.GetProperty("methodKind").GetString());
        Assert.True(result.GetProperty("warningCodeDescriptions").TryGetProperty("bias.no-data", out _));
    }
}
