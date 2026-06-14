using System.Text.Json;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Engine.Host;

public static class Program
{
    public static async Task<int> Main(string[] args)
    {
        var formulaDirectory = ResolveFormulaDirectory(args);
        var oneShot = HasFlag(args, "--cli") || HasFlag(args, "--one-shot");
        var oneShotMethod = ResolveOneShotMethod(args);

        if (oneShot && oneShotMethod is null)
        {
            await Console.Error.WriteLineAsync($"--cli erfordert ein Methoden-Argument (z. B. --cli calculate).");
            return 1;
        }

        if (oneShot)
        {
            var requestJson = await Console.In.ReadToEndAsync();
            if (string.IsNullOrWhiteSpace(requestJson))
            {
                await Console.Error.WriteLineAsync($"[engine] keine Eingabe auf stdin.");
                return 1;
            }

            var response = await RunOneShotAsync(formulaDirectory, oneShotMethod!, requestJson);
            Console.Out.Write(response);
            await Console.Out.FlushAsync();
            return 0;
        }

        var app = HttpHost.Build(args, formulaDirectory, out var url);
        try
        {
            await Console.Error.WriteLineAsync($"[engine] listening on {url}");
            await app.RunAsync();
            return 0;
        }
        catch (Exception ex)
        {
            await Console.Error.WriteLineAsync($"[engine] Start fehlgeschlagen: {ex.Message}");
            return 1;
        }
    }

    private static async Task<string> RunOneShotAsync(string formulaDirectory, string method, string requestJson)
    {
        var engine = new EngineService(formulaDirectory);
        return method switch
        {
            "calculate" => await ExecuteOneShotAsync<CalculateRequest, CalculateResponse>(
                requestJson,
                request => CalculateAsync(engine, request)),
            "calculate:explain" => await ExecuteOneShotAsync<ExplainRequest, ExplainResponse>(
                requestJson,
                request => ExplainAsync(engine, request)),
            "profiles:describe" => await ExecuteOneShotAsync<DescribeProfileRequest, DescribeProfileResponse>(
                requestJson,
                request => engine.DescribeProfileAsync(request.ProfileId, CancellationToken.None)),
            "validate" => await ExecuteOneShotAsync<ValidateRequest, ValidateResponse>(
                requestJson,
                request => ValidateAsync(engine, request)),
            "reports:export" => await ExecuteOneShotAsync<ExportReportRequest, ExportReportResponse>(
                requestJson,
                request => engine.ExportReportAsync(request.Project, request.Format, request.Path, CancellationToken.None)),
            "reports:render" => await ExecuteOneShotAsync<RenderReportRequest, RenderReportResponse>(
                requestJson,
                request => engine.RenderReportAsync(request.Project, request.Format, request.Variant, CancellationToken.None)),
            "projects:load" => await ExecuteOneShotAsync<LoadRequest, LoadResponse>(
                requestJson,
                request => LoadProjectAsync(engine, request)),
            "projects:save" => await ExecuteOneShotAsync<SaveRequest, SaveResponse>(
                requestJson,
                request => SaveProjectAsync(engine, request)),
            _ => JsonSerializer.Serialize(
                EngineResponse<object>.Fail(new EngineError(EngineErrorCodes.MethodUnknown, $"Unbekannte CLI-Methode: {method}")),
                EngineSerialization.Options)
        };
    }

    private static async Task<string> ExecuteOneShotAsync<TRequest, TResponse>(
        string requestJson,
        Func<TRequest, Task<TResponse>> execute)
        where TRequest : class
        where TResponse : class
    {
        try
        {
            var request = JsonSerializer.Deserialize<TRequest>(requestJson, EngineSerialization.Options)
                ?? throw new ArgumentException("Body ist erforderlich.");
            var response = await execute(request);
            return JsonSerializer.Serialize(EngineResponse<TResponse>.Ok(response), EngineSerialization.Options);
        }
        catch (Exception ex)
        {
            return JsonSerializer.Serialize(
                EngineResponse<TResponse>.Fail(ToEngineError(ex)),
                EngineSerialization.Options);
        }
    }

    private static async Task<CalculateResponse> CalculateAsync(EngineService engine, CalculateRequest request)
    {
        var (result, profile) = await engine.CalculateAsync(request.Project, CancellationToken.None);
        var profileHeader = ToHeader(profile);
        return new CalculateResponse(
            result,
            profileHeader,
            result.Warnings,
            EngineResponseMetadata.BuildContributions(request.Project, result));
    }

    private static async Task<ExplainResponse> ExplainAsync(EngineService engine, ExplainRequest request)
    {
        var (explanation, profile) = await engine.ExplainAsync(request.Project, request.FormulaIds, CancellationToken.None);
        return new ExplainResponse(explanation, ToHeader(profile));
    }

    private static async Task<ValidateResponse> ValidateAsync(EngineService engine, ValidateRequest request)
    {
        var (report, reference, referenceSuites) = await engine.ValidateAsync(request.Project, request.ReferenceDir, CancellationToken.None);
        return new ValidateResponse(report, reference, referenceSuites);
    }

    private static async Task<LoadResponse> LoadProjectAsync(EngineService engine, LoadRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Path))
        {
            throw new ArgumentException("Pfad ist erforderlich.");
        }
        var project = await engine.LoadProjectAsync(request.Path, CancellationToken.None);
        return new LoadResponse(project, request.Path);
    }

    private static async Task<SaveResponse> SaveProjectAsync(EngineService engine, SaveRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Path) || request.Project is null)
        {
            throw new ArgumentException("Pfad und Projekt sind erforderlich.");
        }
        await engine.SaveProjectAsync(request.Project, request.Path, CancellationToken.None);
        return new SaveResponse(request.Path, new FileInfo(request.Path).Length);
    }

    private static ProfileHeader ToHeader(Messunsicherheit.Domain.Formulas.CalculationProfile profile) =>
        new(profile.Id, profile.DisplayName, profile.Basis);

    private static EngineError ToEngineError(Exception ex)
    {
        var code = ex switch
        {
            JsonException => EngineErrorCodes.RequestInvalidJson,
            ProjectNotFoundException => EngineErrorCodes.ProjectNotFound,
            ExportDirectoryNotFoundException => EngineErrorCodes.ExportDirInvalid,
            DirectoryNotFoundException => EngineErrorCodes.ReferenceDirInvalid,
            NotSupportedException => EngineErrorCodes.ExportUnknownFormat,
            ArgumentException => EngineErrorCodes.RequestInvalidJson,
            FileNotFoundException => EngineErrorCodes.ProfileUnknown,
            InvalidOperationException => EngineErrorCodes.CalculationFailed,
            _ => EngineErrorCodes.EngineInternal
        };
        return new EngineError(code, ex.Message);
    }

    private static string ResolveFormulaDirectory(string[] args)
    {
        for (var i = 0; i < args.Length - 1; i++)
        {
            if (args[i] == "--formula-dir") return args[i + 1];
        }
        var baseDir = AppContext.BaseDirectory;
        var candidate = Path.Combine(baseDir, "data", "formulas");
        return Directory.Exists(candidate) ? candidate : baseDir;
    }

    private static bool HasFlag(string[] args, string flag) => args.Any(a => a == flag);

    private static string? ResolveOneShotMethod(string[] args)
    {
        var idx = Array.IndexOf(args, "--cli");
        if (idx < 0) idx = Array.IndexOf(args, "--one-shot");
        if (idx < 0 || idx >= args.Length - 1) return null;
        var method = args[idx + 1].TrimStart('/');
        return method switch
        {
            "calculate" => "calculate",
            "explain" => "calculate:explain",
            "describe" => "profiles:describe",
            "describe-profile" => "profiles:describe",
            "profiles:describe" => "profiles:describe",
            "validate" => "validate",
            "reports:render" => "reports:render",
            "reports:export" => "reports:export",
            "export-report" => "reports:export",
            "render-report" => "reports:render",
            "load" => "projects:load",
            "save" => "projects:save",
            _ => null
        };
    }

    private sealed record LoadRequest(string Path);
    private sealed record LoadResponse(UncertaintyProject Project, string Path);
    private sealed record SaveRequest(UncertaintyProject Project, string Path);
    private sealed record SaveResponse(string Path, long Bytes);
}
