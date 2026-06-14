using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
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
    public async Task DescribeProfile_RoundtripsThroughCli()
    {
        var requestJson = JsonSerializer.Serialize(
            new DescribeProfileRequest("iso-11352-2025"),
            EngineSerialization.Options);

        var responseJson = await RunOneShotAsync("describe", requestJson);
        var response = JsonSerializer.Deserialize<EngineResponse<DescribeProfileResponse>>(responseJson, EngineSerialization.Options);

        Assert.NotNull(response);
        Assert.Null(response!.Error);
        Assert.NotNull(response.Result);
        Assert.Equal("iso-11352-2025", response.Result!.ProfileId);
        Assert.Equal(UncertaintyMethodKind.TopDown, response.Result.MethodKind);
        Assert.NotEmpty(response.Result.FormulaMetadata);
        Assert.True(response.Result.WarningCodeDescriptions.ContainsKey("precision.too-few-values"));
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

    [Fact]
    public async Task OneShot_DoesNotBindHttpPort_AndKeepsStdoutJsonOnly()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var occupiedPort = ((IPEndPoint)listener.LocalEndpoint).Port;

        var projectJson = await File.ReadAllTextAsync(ExampleProjectPath);
        var request = new CalculateRequest(JsonSerializer.Deserialize<UncertaintyProject>(projectJson, JsonSerialization.Options)!);
        var requestJson = JsonSerializer.Serialize(request, EngineSerialization.Options);

        var run = await RunOneShotDetailedAsync(
            "calculate",
            requestJson,
            "--http-port",
            occupiedPort.ToString());

        Assert.Equal(0, run.ExitCode);
        Assert.StartsWith("{", run.Stdout.TrimStart());
        Assert.DoesNotContain("Hosting failed", run.Stdout);
        Assert.DoesNotContain("listening on", run.Stdout);

        var response = JsonSerializer.Deserialize<EngineResponse<CalculateResponse>>(run.Stdout, EngineSerialization.Options);
        Assert.NotNull(response);
        Assert.Null(response!.Error);
        Assert.NotNull(response.Result);
    }

    [Fact]
    public async Task ServerMode_PortConflict_ExitsWithCleanError()
    {
        using var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        var occupiedPort = ((IPEndPoint)listener.LocalEndpoint).Port;

        var run = await RunServerAsync(occupiedPort);

        Assert.NotEqual(0, run.ExitCode);
        Assert.Contains("Start fehlgeschlagen", run.Stderr);
        Assert.DoesNotContain("\"schemaVersion\"", run.Stdout);
    }

    private static async Task<string> RunOneShotAsync(string method, string requestJson)
    {
        var run = await RunOneShotDetailedAsync(method, requestJson);
        Assert.Equal(0, run.ExitCode);
        Assert.StartsWith("{", run.Stdout.TrimStart());
        Assert.DoesNotContain("Hosting failed", run.Stdout);
        return run.Stdout;
    }

    private static async Task<CliRun> RunOneShotDetailedAsync(
        string method,
        string requestJson,
        params string[] extraArgs)
    {
        var psi = CreateEngineStartInfo();
        psi.ArgumentList.Add("--cli");
        psi.ArgumentList.Add(method);
        psi.ArgumentList.Add("--formula-dir");
        psi.ArgumentList.Add(FormulaDir);
        foreach (var arg in extraArgs)
        {
            psi.ArgumentList.Add(arg);
        }

        using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Engine konnte nicht gestartet werden.");
        await proc.StandardInput.WriteAsync(requestJson);
        proc.StandardInput.Close();

        var stdout = await proc.StandardOutput.ReadToEndAsync();
        var stderr = await proc.StandardError.ReadToEndAsync();
        await proc.WaitForExitAsync();

        return new CliRun(proc.ExitCode, stdout, stderr);
    }

    private static async Task<CliRun> RunServerAsync(int port)
    {
        var psi = CreateEngineStartInfo();
        psi.ArgumentList.Add("--http-port");
        psi.ArgumentList.Add(port.ToString());
        psi.ArgumentList.Add("--formula-dir");
        psi.ArgumentList.Add(FormulaDir);

        using var proc = Process.Start(psi) ?? throw new InvalidOperationException("Engine konnte nicht gestartet werden.");
        proc.StandardInput.Close();

        var stdoutTask = proc.StandardOutput.ReadToEndAsync();
        var stderrTask = proc.StandardError.ReadToEndAsync();
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await proc.WaitForExitAsync(timeout.Token);

        return new CliRun(proc.ExitCode, await stdoutTask, await stderrTask);
    }

    private static ProcessStartInfo CreateEngineStartInfo()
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
        return psi;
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

    private sealed record CliRun(int ExitCode, string Stdout, string Stderr);
}
