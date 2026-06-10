using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// End-to-End-Tests gegen die gebaute Engine-EXE im One-Shot-CLI-Modus.
/// Verifiziert: Engine laeuft, stdin -> stdout Round-Trip, jede Engine-Aktion
/// liefert sinnvolle Antworten, `validate` mit Reference-Dir liefert PASSED
/// fuer die bekannten Referenz-Suiten (analog ReferenceValidationTests).
/// </summary>
public sealed class CliTests
{
    private static string EngineExePath => ResolveEngineExe();

    private static string FormulaDir => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "data", "formulas"));

    private static string ExampleProjectPath => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "projects", "example-project.json"));

    private static string ReferenceDir => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "reference-validation"));

    [Fact]
    public async Task Calculate_RoundtripsThroughCli()
    {
        var projectJson = await File.ReadAllTextAsync(ExampleProjectPath);
        var request = new CalculateRequest(JsonSerializer.Deserialize<UncertaintyProject>(projectJson, JsonSerialization.Options)!);
        var requestJson = JsonSerializer.Serialize(request, EngineSerialization.Options);

        var responseJson = await RunOneShotAsync("calculate", requestJson);
        var response = JsonSerializer.Deserialize<EngineResponse<CalculateResponse>>(responseJson, EngineSerialization.Options);

        Assert.NotNull(response);
        Assert.Null(response!.Error);
        Assert.NotNull(response.Result);
        Assert.True(response.Result.Result.CombinedStandardUncertainty > 0);
        Assert.Equal("iso-11352-2025", response.Result.Profile.Id);
    }

    [Fact]
    public async Task Explain_RoundtripsThroughCli()
    {
        var projectJson = await File.ReadAllTextAsync(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(projectJson, JsonSerialization.Options)!;
        var request = new ExplainRequest(project);
        var requestJson = JsonSerializer.Serialize(request, EngineSerialization.Options);

        var responseJson = await RunOneShotAsync("explain", requestJson);
        var response = JsonSerializer.Deserialize<EngineResponse<ExplainResponse>>(responseJson, EngineSerialization.Options);

        Assert.NotNull(response);
        Assert.Null(response!.Error);
        Assert.NotEmpty(response.Result!.Explanation.Items);
    }

    [Fact]
    public async Task Validate_AgainstReferenceDir_ReturnsPassed()
    {
        var projectJson = await File.ReadAllTextAsync(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(projectJson, JsonSerialization.Options)!;
        var request = new ValidateRequest(project, ReferenceDir);
        var requestJson = JsonSerializer.Serialize(request, EngineSerialization.Options);

        var responseJson = await RunOneShotAsync("validate", requestJson);
        var response = JsonSerializer.Deserialize<EngineResponse<ValidateResponse>>(responseJson, EngineSerialization.Options);

        Assert.NotNull(response);
        Assert.Null(response!.Error);
        Assert.NotNull(response.Result!.ReferenceReport);
        // Die 10 bekannten Referenzsuiten muessen denselben Status liefern wie die
        // bestehenden ReferenceValidationTests (Phase 1 von diesem Commit).
        Assert.Equal("Passed", response.Result.ReferenceReport!.Status);
        Assert.True(response.Result.ReferenceReport.Passed);
        Assert.Equal(10, response.Result.ReferenceReport.SuiteCount);
    }

    [Fact]
    public async Task ExportReport_WritesJsonFile()
    {
        var tmp = Path.Combine(Path.GetTempPath(), $"engine-export-{Guid.NewGuid():N}.json");
        try
        {
            var projectJson = await File.ReadAllTextAsync(ExampleProjectPath);
            var project = JsonSerializer.Deserialize<UncertaintyProject>(projectJson, JsonSerialization.Options)!;
            var request = new ExportReportRequest(project, "json", tmp);
            var requestJson = JsonSerializer.Serialize(request, EngineSerialization.Options);

            var responseJson = await RunOneShotAsync("export-report", requestJson);
            var response = JsonSerializer.Deserialize<EngineResponse<ExportReportResponse>>(responseJson, EngineSerialization.Options);

            Assert.NotNull(response);
            Assert.Null(response!.Error);
            Assert.True(File.Exists(tmp));
            Assert.True(new FileInfo(tmp).Length > 0);
            // Inhalt muss ein AuditReport sein (enthaelt Pflichtfelder).
            var content = await File.ReadAllTextAsync(tmp);
            Assert.Contains("\"profileDisplayName\"", content);
            Assert.Contains("\"result\"", content);
        }
        finally
        {
            if (File.Exists(tmp)) File.Delete(tmp);
        }
    }

    [Fact]
    public async Task InvalidJson_ReturnsRequestInvalidJsonError()
    {
        var responseJson = await RunOneShotAsync("calculate", "{ this is not valid json");
        var response = JsonSerializer.Deserialize<EngineResponse<CalculateResponse>>(responseJson, EngineSerialization.Options);
        Assert.NotNull(response);
        Assert.NotNull(response!.Error);
        Assert.Equal(EngineErrorCodes.RequestInvalidJson, response.Error!.Code);
    }

    private static async Task<string> RunOneShotAsync(string method, string requestJson)
    {
        var psi = new ProcessStartInfo
        {
            FileName = EngineExePath,
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };
        // Engine-Apphost braucht DOTNET_ROOT, wenn .NET nur im User-Profil installiert ist
        // (z. B. lokales $HOME/.dotnet). Wir leiten den Pfad vom Test-Prozess durch.
        var dotnetRoot = Environment.GetEnvironmentVariable("DOTNET_ROOT");
        if (string.IsNullOrWhiteSpace(dotnetRoot))
        {
            dotnetRoot = Path.GetDirectoryName(typeof(object).Assembly.Location);
            if (dotnetRoot is not null)
            {
                // dotnet binary lebt in einem "shared"-Pfad oder in $DOTNET_ROOT.
                // Wir suchen rueckwaerts nach dem ersten "shared"-Vorkommen und nehmen
                // das Verzeichnis davor als DOTNET_ROOT.
                var sharedIdx = dotnetRoot.IndexOf($"{Path.DirectorySeparatorChar}shared{Path.DirectorySeparatorChar}", StringComparison.Ordinal);
                if (sharedIdx > 0)
                {
                    dotnetRoot = dotnetRoot[..sharedIdx];
                }
            }
        }
        if (!string.IsNullOrWhiteSpace(dotnetRoot))
        {
            psi.Environment["DOTNET_ROOT"] = dotnetRoot;
        }
        psi.ArgumentList.Add("--cli");
        psi.ArgumentList.Add(method);
        psi.ArgumentList.Add("--formula-dir");
        psi.ArgumentList.Add(FormulaDir);

        using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Engine konnte nicht gestartet werden.");
        await proc.StandardInput.WriteAsync(requestJson);
        proc.StandardInput.Close();

        var stdout = await proc.StandardOutput.ReadToEndAsync();
        var stderr = await proc.StandardError.ReadToEndAsync();
        await proc.WaitForExitAsync();

        Assert.True(proc.ExitCode == 0, $"Engine-Exitcode {proc.ExitCode}. stderr: {stderr}. stdout[head]: {stdout[..Math.Min(stdout.Length, 400)]}");
        return stdout;
    }

    private static string ResolveEngineExe()
    {
        // Wir laufen im Test-BIN; die Engine-EXE liegt sibling im selben bin/-Verzeichnis.
        var testDir = AppContext.BaseDirectory;
        var candidates = new[]
        {
            Path.Combine(testDir, "engine.exe"),
            Path.Combine(testDir, "engine"),
            // Fallback: gehe zwei Ebenen hoch und suche im bin-Verzeichnis
            Path.Combine(testDir, "..", "..", "..", "..", "Messunsicherheit.Engine.Host", "bin", "Debug", "net8.0", "engine.exe"),
            Path.Combine(testDir, "..", "..", "..", "..", "Messunsicherheit.Engine.Host", "bin", "Debug", "net8.0", "engine")
        };
        foreach (var c in candidates)
        {
            if (File.Exists(c)) return c;
        }
        throw new FileNotFoundException("engine.exe / engine nicht gefunden. Getestet: " + string.Join(", ", candidates));
    }
}
