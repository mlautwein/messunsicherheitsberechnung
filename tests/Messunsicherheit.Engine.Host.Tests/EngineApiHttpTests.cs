using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Messunsicherheit.Application.Validation;
using Microsoft.AspNetCore.Builder;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Startet den echten Engine-Host (ASP.NET-Core-Kestrel, Loopback) einmalig auf
/// einem freien Port und kopiert die Formelprofile in ein temporaeres
/// Verzeichnis. Zusaetzlich liegt dort ein absichtlich kaputtes Profil
/// (<c>broken-null.json</c>) fuer den Berechnungsfehler-Fall.
/// </summary>
public sealed class EngineHttpFixture : IAsyncLifetime
{
    private WebApplication? _app;
    public HttpClient Client { get; private set; } = default!;
    public string FormulaDir { get; private set; } = default!;

    public async Task InitializeAsync()
    {
        // Der ausgelieferte Engine-Host laeuft mit InvariantGlobalization=true.
        // Der Test-Prozess erbt sonst die Maschinen-Locale (z. B. de-DE mit
        // Dezimalkomma), was die kultur-sensible Trace-Formatierung verfaelschen
        // wuerde. Wir spiegeln daher die Produktions-Invariant-Kultur.
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.DefaultThreadCurrentUICulture = CultureInfo.InvariantCulture;

        FormulaDir = Path.Combine(Path.GetTempPath(), $"engine-api-tests-{Guid.NewGuid():N}");
        Directory.CreateDirectory(FormulaDir);
        foreach (var file in Directory.GetFiles(EngineApiPaths.FormulaDir, "*.json"))
        {
            File.Copy(file, Path.Combine(FormulaDir, Path.GetFileName(file)), overwrite: true);
        }
        // Profil, das zu null deserialisiert -> loest calculation.failed aus.
        await File.WriteAllTextAsync(Path.Combine(FormulaDir, "broken-null.json"), "null");

        var port = GetFreePort();
        _app = HttpHost.Build(new[] { "--http-port", port.ToString(CultureInfo.InvariantCulture) }, FormulaDir, out var url);
        await _app.StartAsync();
        Client = new HttpClient { BaseAddress = new Uri(url) };
    }

    public async Task DisposeAsync()
    {
        Client?.Dispose();
        if (_app is not null)
        {
            await _app.StopAsync();
            await _app.DisposeAsync();
        }
        try { Directory.Delete(FormulaDir, recursive: true); } catch { /* best effort */ }
    }

    private static int GetFreePort()
    {
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        return port;
    }
}

/// <summary>
/// HTTP-Vertrags-, Snapshot- und Fehlertests gegen die laufende Engine-Loopback-API.
/// Belegt: stabile Endpunkte, schemakonforme Antworten, wertstabile Snapshots
/// (volatile Felder normalisiert) und korrekte Fehler-Codes/HTTP-Status.
/// </summary>
[Collection("EngineHostSerial")]
public sealed class EngineApiHttpTests : IClassFixture<EngineHttpFixture>
{
    private readonly EngineHttpFixture _fx;

    public EngineApiHttpTests(EngineHttpFixture fixture) => _fx = fixture;

    // ---------- Contract: Endpunkt liefert 200 + schemakonforme Antwort ----------

    [Fact]
    public async Task Calculate_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/calculate", ReadSample("calculate.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "calculate.response.schema.json");
    }

    [Fact]
    public async Task GumEvaluate_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/gum:evaluate", ReadSample("gum-evaluate.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "gum-evaluate.response.schema.json");

        var result = body!["result"]!;
        Assert.Equal("GumGuf", result["methodKind"]!.GetValue<string>());
        // Additives Modell y = a + b: u_c = 5, U = 10.
        Assert.Equal(5.0, result["standardUncertainty"]!.GetValue<double>(), 9);
        Assert.Equal(10.0, result["expandedUncertainty"]!.GetValue<double>(), 9);
    }

    [Fact]
    public async Task GumEvaluate_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/gum:evaluate", ReadSample("gum-evaluate.request.json"));
        AssertSnapshot(raw, "gum-evaluate.response.json");
    }

    [Fact]
    public async Task GumEvaluate_WithoutMeasurementModel_ReturnsMissingEquation()
    {
        // Das calculate-Beispielprojekt traegt kein measurementModel.
        var (status, body, _) = await PostAsync("/v1/gum:evaluate", ReadSample("calculate.request.json"));
        AssertError(status, body, HttpStatusCode.UnprocessableEntity, "gum.model.missing_equation");
    }

    [Fact]
    public async Task GumEvaluate_UndefinedSymbol_ReturnsModelError()
    {
        var root = JsonNode.Parse(ReadSample("gum-evaluate.request.json"))!.AsObject();
        root["project"]!["measurementModel"]!["equation"] = "y = a + zzz";
        var (status, body, _) = await PostAsync("/v1/gum:evaluate", root.ToJsonString());
        AssertError(status, body, HttpStatusCode.UnprocessableEntity, "gum.model.undefined_symbol");
    }

    [Fact]
    public async Task MonteCarloRun_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/montecarlo:run", ReadSample("montecarlo-run.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "montecarlo-run.response.schema.json");

        var result = body!["result"]!;
        Assert.Equal("GumMonteCarlo", result["methodKind"]!.GetValue<string>());
        var sampleCount = result["sampleCount"]!.GetValue<int>();
        Assert.Equal(100000, sampleCount);

        // Histogramm-Summe == Stichprobenzahl (vollstaendig serverseitig erzeugt).
        var histogram = result["histogram"]!.AsArray();
        Assert.Equal(50, histogram.Count);
        var sum = histogram.Sum(b => b!["frequency"]!.GetValue<int>());
        Assert.Equal(sampleCount, sum);

        // Quantile sortiert; Mittelwert ~ 30 (additives Modell y = a + b).
        Assert.True(result["quantile2_5"]!.GetValue<double>() < result["quantile97_5"]!.GetValue<double>());
        Assert.InRange(result["mean"]!.GetValue<double>(), 29.0, 31.0);
    }

    [Fact]
    public async Task MonteCarloRun_Deterministic_SameSeedSameMean()
    {
        var sample = ReadSample("montecarlo-run.request.json");
        var (_, first, _) = await PostAsync("/v1/montecarlo:run", sample);
        var (_, second, _) = await PostAsync("/v1/montecarlo:run", sample);
        Assert.Equal(
            first!["result"]!["mean"]!.GetValue<double>(),
            second!["result"]!["mean"]!.GetValue<double>());
        Assert.Equal(
            first["result"]!["standardUncertainty"]!.GetValue<double>(),
            second["result"]!["standardUncertainty"]!.GetValue<double>());
    }

    [Fact]
    public async Task MonteCarloRun_UnsupportedDistribution_ReturnsError()
    {
        var root = JsonNode.Parse(ReadSample("montecarlo-run.request.json"))!.AsObject();
        root["project"]!["measurementModel"]!["inputQuantities"]![0]!["distribution"] = "Empirical";
        var (status, body, _) = await PostAsync("/v1/montecarlo:run", root.ToJsonString());
        AssertError(status, body, HttpStatusCode.UnprocessableEntity, "mc.distribution.unsupported");
    }

    [Fact]
    public async Task MonteCarloRun_WithoutMeasurementModel_ReturnsMissingEquation()
    {
        var (status, body, _) = await PostAsync("/v1/montecarlo:run", ReadSample("calculate.request.json"));
        AssertError(status, body, HttpStatusCode.UnprocessableEntity, "mc.model.missing_equation");
    }

    [Fact]
    public async Task EvaluateCurve_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/uncertainty:evaluate-curve", ReadSample("uncertainty-curve.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "uncertainty-curve.response.schema.json");

        var result = body!["result"]!;
        Assert.Equal("iso-11352-2025", result["profileId"]!.GetValue<string>());
        Assert.False(string.IsNullOrWhiteSpace(result["profileVersion"]!.GetValue<string>()));
        Assert.Equal("mg/L", result["unit"]!.GetValue<string>());

        var points = result["points"]!.AsArray();
        Assert.Equal(10, points.Count);
        Assert.Equal(1.0, points[0]!["x"]!.GetValue<double>(), 6);
        Assert.Equal(100.0, points[^1]!["x"]!.GetValue<double>(), 6);

        // Das Beispielprojekt konfiguriert switchConcentration=5 innerhalb [1,100]
        // -> der Crossover ist fachlich bestimmbar und wird geliefert.
        var crossover = result["crossoverPoint"]!.AsObject();
        Assert.Equal(5.0, crossover["x"]!.GetValue<double>(), 6);
        Assert.True(crossover["absoluteValue"]!.GetValue<double>() > 0);
        Assert.True(crossover["relativeValue"]!.GetValue<double>() > 0);
    }

    [Fact]
    public async Task EvaluateCurve_WithoutSwitchConcentration_OmitsCrossover()
    {
        var (status, body, raw) = await PostAsync("/v1/uncertainty:evaluate-curve", BuildCurveRequestWithoutSwitch());
        AssertOk(status, body);
        AssertSchema(raw, "uncertainty-curve.response.schema.json");

        var result = body!["result"]!.AsObject();
        // crossoverPoint ist additiv/optional und fehlt, wenn nicht bestimmbar.
        Assert.False(result.ContainsKey("crossoverPoint"));
        Assert.Contains(
            "curve.crossover-undetermined",
            result["warnings"]!.AsArray().Select(w => w!["code"]!.GetValue<string>()));
    }

    [Fact]
    public async Task EvaluateCurve_InvalidRange_ReturnsInvalidJson()
    {
        var (status, body, _) = await PostAsync("/v1/uncertainty:evaluate-curve", BuildCurveRequestWithRange(min: 100.0, max: 1.0, points: 5));
        AssertError(status, body, HttpStatusCode.BadRequest, EngineErrorCodes.RequestInvalidJson);
    }

    [Fact]
    public async Task DescribeProfile_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/profiles:describe", ReadSample("profiles-describe.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "profiles-describe.response.schema.json");

        var result = body!["result"]!;
        Assert.Equal("iso-11352-2025", result["profileId"]!.GetValue<string>());
        Assert.Equal("TopDown", result["methodKind"]!.GetValue<string>());
        // Beschreibende Metadaten sind vorhanden und nicht leer.
        Assert.True(result["formulaMetadata"]!.AsArray().Count > 0);
        Assert.True(result["requiredInputs"]!.AsArray().Count > 0);
        // Warncode-Bedeutungen decken die vom Rechenkern emittierten Codes ab.
        var warningCodes = result["warningCodeDescriptions"]!.AsObject().Select(kv => kv.Key).ToList();
        Assert.Contains("precision.too-few-values", warningCodes);
        Assert.Contains("bias.too-few-values", warningCodes);
    }

    [Fact]
    public async Task DescribeProfile_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/profiles:describe", ReadSample("profiles-describe.request.json"));
        AssertSnapshot(raw, "profiles-describe.response.json");
    }

    [Fact]
    public async Task DescribeProfile_EmptyBody_DescribesDefaultProfile()
    {
        // Body ist additiv/optional: ohne profileId wird das Default-Profil beschrieben.
        var (status, body, _) = await PostAsync("/v1/profiles:describe", "{}");
        AssertOk(status, body);
        Assert.Equal("iso-11352-2025", body!["result"]!["profileId"]!.GetValue<string>());
    }

    [Fact]
    public async Task DescribeProfile_UnknownProfile_ReturnsProfileUnknown()
    {
        var (status, body, raw) = await PostAsync(
            "/v1/profiles:describe",
            BuildJson(("profileId", "does-not-exist")));
        AssertError(status, body, HttpStatusCode.NotFound, EngineErrorCodes.ProfileUnknown);
        AssertSchema(raw, "error.response.schema.json");
    }

    [Fact]
    public async Task Explain_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/calculate:explain", ReadSample("explain.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "explain.response.schema.json");
        Assert.True(body!["result"]!["explanation"]!["items"]!.AsArray().Count > 0);
    }

    [Fact]
    public async Task Validate_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/validate", ReadSample("validate.request.json"));
        AssertOk(status, body);
        AssertSchema(raw, "validate.response.schema.json");
        Assert.Equal("Passed", body!["result"]!["report"]!["status"]!.GetValue<string>());
        Assert.Empty(body["result"]!["referenceSuites"]!.AsArray());
    }

    [Fact]
    public async Task Validate_WithReferenceDir_ContainsReferenceDetails()
    {
        var (status, body, raw) = await PostAsync("/v1/validate", BuildValidateRequestWithReferenceDir(EngineApiPaths.ReferenceDir));
        AssertOk(status, body);
        AssertSchema(raw, "validate.response.schema.json");

        var result = body!["result"]!;
        var referenceReport = result["referenceReport"]!;
        Assert.Equal("Passed", referenceReport["status"]!.GetValue<string>());
        Assert.True(referenceReport["passed"]!.GetValue<bool>());
        Assert.Equal(10, referenceReport["suiteCount"]!.GetValue<int>());
        Assert.Equal(11, referenceReport["caseCount"]!.GetValue<int>());

        var suites = result["referenceSuites"]!.AsArray();
        Assert.Equal(10, suites.Count);
        Assert.All(suites, suite =>
        {
            Assert.Equal("Passed", suite!["status"]!.GetValue<string>());
            Assert.Empty(suite["schemaErrors"]!.AsArray());
        });

        var nordtest = suites
            .Select(suite => suite!.AsObject())
            .Single(suite => suite["suiteId"]!.GetValue<string>() == "nordtest-tr537-bod-crm");
        Assert.Equal("reference", nordtest["dataStatus"]!.GetValue<string>());

        var nordtestCases = nordtest["cases"]!.AsArray();
        var nordtestCase = Assert.Single(nordtestCases)!.AsObject();
        Assert.Equal("nordtest-tr537-bod-crm-001", nordtestCase["caseId"]!.GetValue<string>());
        Assert.Equal("Passed", nordtestCase["status"]!.GetValue<string>());
        var nordtestMetricNames = nordtestCase["metricComparisons"]!.AsArray()
            .Select(metric => metric!["metricName"]!.GetValue<string>())
            .ToList();
        Assert.Contains("reportedValue", nordtestMetricNames);
        Assert.Contains("precisionStandardUncertainty", nordtestMetricNames);
        Assert.Contains("relativeUncertaintyPercent", nordtestMetricNames);
        Assert.Contains("precision-replicates.intermediate.mean", nordtestMetricNames);
        Assert.Contains("bias-single-reference.intermediate.bias", nordtestMetricNames);
        Assert.Contains(
            "precision.too-few-values",
            nordtestCase["expectedWarningCodes"]!.AsArray().Select(code => code!.GetValue<string>()));
        Assert.Contains(
            "precision.too-few-values",
            nordtestCase["actualWarningCodes"]!.AsArray().Select(code => code!.GetValue<string>()));

        var handCalculatedSuites = suites
            .Select(suite => suite!.AsObject())
            .Where(suite => suite["suiteId"]!.GetValue<string>().StartsWith("hc-", StringComparison.Ordinal))
            .ToList();
        Assert.Equal(4, handCalculatedSuites.Count);
        Assert.All(handCalculatedSuites, suite => Assert.Equal("hand-calculated", suite["dataStatus"]!.GetValue<string>()));
    }

    [Fact]
    public async Task ExportReport_Contract()
    {
        var path = TempFile("report.json");
        try
        {
            var (status, body, raw) = await PostAsync("/v1/reports:export", BuildExportRequest("json", path));
            AssertOk(status, body);
            AssertSchema(raw, "export-report.response.schema.json");
            Assert.True(File.Exists(path));
        }
        finally { TryDelete(path); }
    }

    [Fact]
    public async Task ProjectLoad_Contract()
    {
        var (status, body, raw) = await PostAsync("/v1/projects:load", BuildJson(("path", EngineApiPaths.ExampleProjectPath)));
        AssertOk(status, body);
        AssertSchema(raw, "project-load.response.schema.json");
    }

    [Fact]
    public async Task ProjectSave_Contract()
    {
        var path = TempFile("saved-project.json");
        try
        {
            var (status, body, raw) = await PostAsync("/v1/projects:save", BuildSaveRequest(path));
            AssertOk(status, body);
            AssertSchema(raw, "project-save.response.schema.json");
            Assert.True(File.Exists(path));
        }
        finally { TryDelete(path); }
    }

    [Fact]
    public async Task ProjectSaveLoad_UiMetadataRoundtrip()
    {
        var path = TempFile("ui-meta-project.json");
        try
        {
            var (saveStatus, saveBody, _) = await PostAsync(
                "/v1/projects:save",
                BuildSaveRequestWithUiMetadata(path, "Eine Beschreibung", "Ein paar Bemerkungen"));
            AssertOk(saveStatus, saveBody);

            var (loadStatus, loadBody, raw) = await PostAsync("/v1/projects:load", BuildJson(("path", path)));
            AssertOk(loadStatus, loadBody);
            AssertSchema(raw, "project-load.response.schema.json");

            var meta = loadBody!["result"]!["uiMetadata"];
            Assert.NotNull(meta);
            Assert.Equal("Eine Beschreibung", meta!["description"]!.GetValue<string>());
            Assert.Equal("Ein paar Bemerkungen", meta["remarks"]!.GetValue<string>());
        }
        finally { TryDelete(path); }
    }

    [Fact]
    public async Task ProjectLoad_WithoutUiMetadata_OmitsField()
    {
        // Abwaertskompatibilitaet: das committete Beispielprojekt hat kein
        // uiMetadata -> die Antwort darf das Feld nicht enthalten.
        var (status, body, _) = await PostAsync("/v1/projects:load", BuildJson(("path", EngineApiPaths.ExampleProjectPath)));
        AssertOk(status, body);
        Assert.False(body!["result"]!.AsObject().ContainsKey("uiMetadata"));
    }

    // ---------- Snapshot: wertstabile Antwort gegen committete Beispiele ----------

    [Fact]
    public async Task Calculate_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/calculate", ReadSample("calculate.request.json"));
        AssertSnapshot(raw, "calculate.response.json");
    }

    [Fact]
    public async Task Explain_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/calculate:explain", ReadSample("explain.request.json"));
        AssertSnapshot(raw, "explain.response.json");
    }

    [Fact]
    public async Task Validate_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/validate", ReadSample("validate.request.json"));
        AssertSnapshot(raw, "validate.response.json");
    }

    [Fact]
    public async Task ExportReport_MatchesSnapshot()
    {
        var path = TempFile("report.json");
        try
        {
            var (_, _, raw) = await PostAsync("/v1/reports:export", BuildExportRequest("json", path));
            AssertSnapshot(raw, "export-report.response.json");
        }
        finally { TryDelete(path); }
    }

    [Fact]
    public async Task ProjectLoad_MatchesSnapshot()
    {
        var (_, _, raw) = await PostAsync("/v1/projects:load", BuildJson(("path", EngineApiPaths.ExampleProjectPath)));
        AssertSnapshot(raw, "project-load.response.json");
    }

    [Fact]
    public async Task ProjectSave_MatchesSnapshot()
    {
        var path = TempFile("saved-project.json");
        try
        {
            var (_, _, raw) = await PostAsync("/v1/projects:save", BuildSaveRequest(path));
            AssertSnapshot(raw, "project-save.response.json");
        }
        finally { TryDelete(path); }
    }

    // ---------- Fehlerfaelle: HTTP-Status + stabiler error.code ----------

    [Fact]
    public async Task Error_InvalidJson()
    {
        var (status, body, raw) = await PostAsync("/v1/calculate", "{ this is not valid json");
        AssertError(status, body, HttpStatusCode.BadRequest, EngineErrorCodes.RequestInvalidJson);
        AssertSchema(raw, "error.response.schema.json");
    }

    [Fact]
    public async Task Error_MissingField()
    {
        var (status, body, _) = await PostAsync("/v1/calculate", "{}");
        AssertError(status, body, HttpStatusCode.BadRequest, EngineErrorCodes.RequestInvalidJson);
    }

    [Fact]
    public async Task Error_UnknownProfile()
    {
        var (status, body, _) = await PostAsync("/v1/calculate", BuildCalculateRequestWithProfile("does-not-exist"));
        AssertError(status, body, HttpStatusCode.NotFound, EngineErrorCodes.ProfileUnknown);
    }

    [Fact]
    public async Task Error_ProjectNotFound()
    {
        var (status, body, raw) = await PostAsync("/v1/projects:load", BuildJson(("path", "/no/such/dir/missing-project.json")));
        // Fehlende Projektdatei hat einen eigenen Code (nicht mehr profile.unknown).
        AssertError(status, body, HttpStatusCode.NotFound, EngineErrorCodes.ProjectNotFound);
        AssertSchema(raw, "error.response.schema.json");
    }

    [Fact]
    public async Task Error_ExportDirInvalid()
    {
        var badPath = Path.Combine("/no/such/dir", $"report-{Guid.NewGuid():N}.json");
        var (status, body, raw) = await PostAsync("/v1/reports:export", BuildExportRequest("json", badPath));
        // Ungueltiges Export-Zielverzeichnis hat einen eigenen Code (nicht reference_dir.invalid).
        AssertError(status, body, HttpStatusCode.BadRequest, EngineErrorCodes.ExportDirInvalid);
        AssertSchema(raw, "error.response.schema.json");
    }

    [Fact]
    public async Task Error_CalculationFailed()
    {
        var (status, body, _) = await PostAsync("/v1/calculate", BuildCalculateRequestWithProfile("broken-null"));
        AssertError(status, body, HttpStatusCode.UnprocessableEntity, EngineErrorCodes.CalculationFailed);
    }

    // ---------- Helpers ----------

    private async Task<(HttpStatusCode Status, JsonNode? Body, string Raw)> PostAsync(string path, string json)
    {
        using var content = new StringContent(json, Encoding.UTF8, "application/json");
        using var response = await _fx.Client.PostAsync(path, content);
        var raw = await response.Content.ReadAsStringAsync();
        return (response.StatusCode, JsonNode.Parse(raw), raw);
    }

    private static void AssertOk(HttpStatusCode status, JsonNode? body)
    {
        Assert.Equal(HttpStatusCode.OK, status);
        Assert.NotNull(body);
        Assert.True(body!["error"] is null, $"Unerwarteter Fehler: {body["error"]?.ToJsonString()}");
        Assert.NotNull(body["result"]);
        Assert.Equal("1.0", body["schemaVersion"]!.GetValue<string>());
    }

    private static void AssertError(HttpStatusCode status, JsonNode? body, HttpStatusCode expectedStatus, string expectedCode)
    {
        Assert.Equal(expectedStatus, status);
        Assert.NotNull(body);
        Assert.True(body!["result"] is null);
        Assert.Equal(expectedCode, body["error"]!["code"]!.GetValue<string>());
    }

    private static void AssertSchema(string raw, string schemaFile)
    {
        var bundled = SchemaBundler.Bundle(EngineApiPaths.Schema(schemaFile), EngineApiPaths.CommonSchema);
        var errors = ValidationSchemaValidator.Validate(raw, bundled);
        Assert.True(errors.Count == 0, $"Antwort verletzt {schemaFile}:\n{string.Join("\n", errors)}");
    }

    private static void AssertSnapshot(string actualRaw, string sampleFile)
    {
        var actual = NormalizeAndCanonicalize(JsonNode.Parse(actualRaw)!);
        var expected = NormalizeAndCanonicalize(JsonNode.Parse(File.ReadAllText(EngineApiPaths.Sample(sampleFile)))!);
        Assert.Equal(expected, actual);
    }

    private static string ReadSample(string name) => File.ReadAllText(EngineApiPaths.Sample(name));

    private static string BuildJson(params (string Key, string Value)[] fields)
    {
        var obj = new JsonObject();
        foreach (var (key, value) in fields)
        {
            obj[key] = value;
        }
        return obj.ToJsonString();
    }

    private static string BuildExportRequest(string format, string path)
    {
        var obj = new JsonObject
        {
            ["project"] = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath)),
            ["format"] = format,
            ["path"] = path
        };
        return obj.ToJsonString();
    }

    private static string BuildSaveRequest(string path)
    {
        var obj = new JsonObject
        {
            ["project"] = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath)),
            ["path"] = path
        };
        return obj.ToJsonString();
    }

    private static string BuildSaveRequestWithUiMetadata(string path, string description, string remarks)
    {
        var obj = new JsonObject
        {
            ["project"] = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath)),
            ["path"] = path,
            ["uiMetadata"] = new JsonObject { ["description"] = description, ["remarks"] = remarks }
        };
        return obj.ToJsonString();
    }

    private static string BuildValidateRequestWithReferenceDir(string referenceDir)
    {
        var obj = JsonNode.Parse(ReadSample("validate.request.json"))!.AsObject();
        obj["referenceDir"] = referenceDir;
        return obj.ToJsonString();
    }

    private static string BuildCalculateRequestWithProfile(string profileId)
    {
        var project = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath))!.AsObject();
        project["calculationProfileId"] = profileId;
        return new JsonObject { ["project"] = project }.ToJsonString();
    }

    private static string BuildCurveRequestWithoutSwitch()
    {
        // Das committete Beispielprojekt hat keinen switchConcentration -> der
        // Crossover ist nicht bestimmbar und wird transparent weggelassen.
        var obj = new JsonObject
        {
            ["project"] = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath)),
            ["range"] = new JsonObject { ["min"] = 1.0, ["max"] = 100.0, ["points"] = 5 }
        };
        return obj.ToJsonString();
    }

    private static string BuildCurveRequestWithRange(double min, double max, int points)
    {
        var obj = new JsonObject
        {
            ["project"] = JsonNode.Parse(File.ReadAllText(EngineApiPaths.ExampleProjectPath)),
            ["range"] = new JsonObject { ["min"] = min, ["max"] = max, ["points"] = points }
        };
        return obj.ToJsonString();
    }

    private static string TempFile(string name) =>
        Path.Combine(Path.GetTempPath(), $"engine-api-{Guid.NewGuid():N}-{name}");

    private static void TryDelete(string path)
    {
        try { if (File.Exists(path)) File.Delete(path); } catch { /* best effort */ }
    }

    // Normalisiert volatile Felder (Engine-Version, Pfade, Bytes, reportId,
    // generatedAt) und erzeugt eine kanonische, schluesselsortierte Darstellung,
    // sodass Reihenfolge und Zahlenformat (STJ vs. Beispiel) keine Rolle spielen.
    private static string NormalizeAndCanonicalize(JsonNode node)
    {
        if (node is JsonObject root && root["engine"] is JsonObject engine && engine.ContainsKey("version"))
        {
            engine["version"] = "X";
        }
        NormalizeVolatileKeys(node);
        var reparsed = JsonNode.Parse(node.ToJsonString())!;
        return Canonical(reparsed);
    }

    private static void NormalizeVolatileKeys(JsonNode? node)
    {
        switch (node)
        {
            case JsonObject obj:
                foreach (var key in obj.Select(kv => kv.Key).ToList())
                {
                    if (key is "path" or "reportId" or "generatedAt")
                    {
                        obj[key] = "X";
                    }
                    else if (key is "bytes")
                    {
                        obj[key] = 0;
                    }
                    else
                    {
                        NormalizeVolatileKeys(obj[key]);
                    }
                }

                break;
            case JsonArray arr:
                foreach (var item in arr)
                {
                    NormalizeVolatileKeys(item);
                }

                break;
        }
    }

    private static string Canonical(JsonNode? node)
    {
        switch (node)
        {
            case null:
                return "null";
            case JsonObject obj:
                var sb = new StringBuilder("{");
                var first = true;
                foreach (var kv in obj.OrderBy(p => p.Key, StringComparer.Ordinal))
                {
                    if (!first) sb.Append(',');
                    first = false;
                    sb.Append(JsonSerializer.Serialize(kv.Key)).Append(':').Append(Canonical(kv.Value));
                }

                return sb.Append('}').ToString();
            case JsonArray arr:
                var sa = new StringBuilder("[");
                for (var i = 0; i < arr.Count; i++)
                {
                    if (i > 0) sa.Append(',');
                    sa.Append(Canonical(arr[i]));
                }

                return sa.Append(']').ToString();
            case JsonValue value:
                var element = value.GetValue<JsonElement>();
                return element.ValueKind switch
                {
                    JsonValueKind.Number => element.GetDouble().ToString("R", CultureInfo.InvariantCulture),
                    JsonValueKind.String => JsonSerializer.Serialize(element.GetString()),
                    JsonValueKind.True => "true",
                    JsonValueKind.False => "false",
                    _ => "null"
                };
            default:
                return "null";
        }
    }
}
