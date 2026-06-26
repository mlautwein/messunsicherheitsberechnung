using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Infrastructure.Validation;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Messunsicherheit.Engine.Host;

/// <summary>
/// ASP.NET-Core-Mini-Host. Bindet standardmaessig auf loopback (127.0.0.1);
/// fuer Container-/Preview-Betrieb laesst sich der Bind-Host additiv ueber
/// <c>--http-host</c> bzw. die Umgebungsvariable <c>ENGINE_HOST_BIND</c>
/// (z. B. <c>0.0.0.0</c>) ueberschreiben. Default und Tauri-Sidecar bleiben
/// unveraendert loopback-only. Jeder Endpunkt delegiert an
/// <see cref="EngineService"/> und verpackt die Antwort in
/// <see cref="EngineResponse{T}"/>.
/// </summary>
public static class HttpHost
{
    public const string DefaultUrl = "http://127.0.0.1:5217";

    public static WebApplication Build(string[] args, string formulaDirectory, out string resolvedUrl)
    {
        var builder = WebApplication.CreateBuilder(args);
        builder.Logging.ClearProviders();
        // Hosting- und Request-Logs sind im CLI-One-Shot-Modus störend (sie
        // verunreinigen die JSON-Antwort auf stdout). Im Server-Modus helfen
        // sie bei der Diagnose. Wir geben nur Warnungen+ auf stderr aus.
        builder.Logging.AddSimpleConsole(opts =>
        {
            opts.SingleLine = true;
            opts.IncludeScopes = false;
        });
        builder.Logging.AddFilter(null, LogLevel.Warning);

        var port = ResolvePort(args);
        var bindHost = ResolveBindHost(args);
        resolvedUrl = $"http://{bindHost}:{port}";
        builder.WebHost.UseUrls(resolvedUrl);

        builder.Services.Configure<JsonOptions>(opts =>
        {
            opts.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
            opts.SerializerOptions.PropertyNameCaseInsensitive = true;
            // Enum-Felder (z. B. Unit, Profile.Basis) kommen aus dem TS-Client als
            // Strings an und muessen zurueck in Enums gemappt werden.
            opts.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
        });

        builder.Services.AddSingleton(_ => new EngineService(formulaDirectory));

        var app = builder.Build();

        // CORS fuer Vite-Default (Phase 2 Vorbereitung, loopback-only).
        app.Use(async (ctx, next) =>
        {
            ctx.Response.Headers["Access-Control-Allow-Origin"] = "http://localhost:5173";
            ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
            ctx.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type";
            if (HttpMethods.IsOptions(ctx.Request.Method))
            {
                ctx.Response.StatusCode = (int)HttpStatusCode.NoContent;
                return;
            }
            await next();
        });

        app.MapGet("/version", () => EngineResponse<object>.Ok(new
        {
            schemaVersion = EngineInfoProvider.SchemaVersion,
            engine = new EngineInfo(EngineInfoProvider.Name, EngineInfoProvider.Version),
            api = "1.0"
        }));

        app.MapGet("/health", () => EngineResponse<object>.Ok(new { status = "ok", uptimeMs = (long)(DateTimeOffset.UtcNow - ProcessStarted).TotalMilliseconds }));

        app.MapPost("/v1/calculate", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<CalculateRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (CalculateRequest).");
                var (result, profile) = await engine.CalculateAsync(request.Project, ctx.RequestAborted);
                var profileHeader = ToHeader(profile);
                return EngineResponse<CalculateResponse>.Ok(new CalculateResponse(
                    result,
                    profileHeader,
                    result.Warnings,
                    EngineResponseMetadata.BuildContributions(request.Project, result)));
            });
        });

        app.MapPost("/v1/uncertainty:evaluate-curve", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<EvaluateCurveRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (EvaluateCurveRequest).");
                if (request.Range is null)
                {
                    throw new ArgumentException("Feld 'range' ist erforderlich (min, max, points).");
                }
                var curve = await engine.EvaluateCurveAsync(
                    request.Project,
                    new Messunsicherheit.Application.Analysis.UncertaintyCurveRange(
                        request.Range.Min, request.Range.Max, request.Range.Points),
                    ctx.RequestAborted);
                return EngineResponse<EvaluateCurveResponse>.Ok(ToCurveResponse(curve));
            });
        });

        app.MapPost("/v1/gum:evaluate", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<GumEvaluateRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (GumEvaluateRequest).");
                var evaluation = engine.EvaluateGum(request.Project);
                return EngineResponse<GumEvaluateResponse>.Ok(ToGumResponse(evaluation));
            });
        });

        app.MapPost("/v1/montecarlo:run", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<MonteCarloRunRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (MonteCarloRunRequest).");
                var evaluation = engine.RunMonteCarlo(request.Project);
                return EngineResponse<MonteCarloRunResponse>.Ok(ToMonteCarloResponse(evaluation));
            });
        });

        app.MapPost("/v1/profiles:describe", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                // Body ist additiv/optional: ohne Body (oder ohne profileId) wird
                // das Default-Profil beschrieben.
                var request = await ReadJsonAsync<DescribeProfileRequest>(ctx, ctx.RequestAborted);
                var response = await engine.DescribeProfileAsync(request?.ProfileId, ctx.RequestAborted);
                return EngineResponse<DescribeProfileResponse>.Ok(response);
            });
        });

        app.MapPost("/v1/calculate:explain", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<ExplainRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (ExplainRequest).");
                var (explanation, profile) = await engine.ExplainAsync(request.Project, request.FormulaIds, ctx.RequestAborted);
                return EngineResponse<ExplainResponse>.Ok(new ExplainResponse(explanation, ToHeader(profile)));
            });
        });

        app.MapPost("/v1/validate", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<ValidateRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (ValidateRequest).");
                var (report, reference, referenceSuites) = await engine.ValidateAsync(request.Project, request.ReferenceDir, ctx.RequestAborted);
                return EngineResponse<ValidateResponse>.Ok(new ValidateResponse(report, reference, referenceSuites));
            });
        });

        app.MapPost("/v1/projects:load", async (HttpContext ctx) =>
        {
            await RunAsync(ctx, async () =>
            {
                var body = await ReadJsonAsync<LoadRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (LoadRequest).");
                if (string.IsNullOrWhiteSpace(body.Path))
                {
                    throw new ArgumentException("Pfad ist erforderlich.");
                }
                var engine = ctx.RequestServices.GetRequiredService<EngineService>();
                var (project, uiMetadata) = await engine.LoadProjectWithMetadataAsync(body.Path, ctx.RequestAborted);
                return EngineResponse<LoadResponse>.Ok(new LoadResponse(project, body.Path, uiMetadata));
            });
        });

        app.MapPost("/v1/projects:save", async (HttpContext ctx) =>
        {
            await RunAsync(ctx, async () =>
            {
                var body = await ReadJsonAsync<SaveRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (SaveRequest).");
                if (string.IsNullOrWhiteSpace(body.Path) || body.Project is null)
                {
                    throw new ArgumentException("Pfad und Projekt sind erforderlich.");
                }
                var engine = ctx.RequestServices.GetRequiredService<EngineService>();
                await engine.SaveProjectAsync(body.Project, body.Path, ctx.RequestAborted, body.UiMetadata);
                return EngineResponse<SaveResponse>.Ok(new SaveResponse(body.Path, new FileInfo(body.Path).Length));
            });
        });

        app.MapPost("/v1/reports:export", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<ExportReportRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (ExportReportRequest).");
                var response = await engine.ExportReportAsync(request.Project, request.Format, request.Path, ctx.RequestAborted);
                return EngineResponse<ExportReportResponse>.Ok(response);
            });
        });

        app.MapPost("/v1/reports:render", async (HttpContext ctx, EngineService engine) =>
        {
            await RunAsync(ctx, async () =>
            {
                var request = await ReadJsonAsync<RenderReportRequest>(ctx, ctx.RequestAborted)
                    ?? throw new ArgumentException("Body ist erforderlich (RenderReportRequest).");
                var response = await engine.RenderReportAsync(request.Project, request.Format, request.Variant, ctx.RequestAborted);
                return EngineResponse<RenderReportResponse>.Ok(response);
            });
        });

        return app;
    }

    private static ProfileHeader ToHeader(Messunsicherheit.Domain.Formulas.CalculationProfile profile) =>
        new(profile.Id, profile.DisplayName, profile.Basis);

    private static GumEvaluateResponse ToGumResponse(Messunsicherheit.Application.Gum.GumEvaluation evaluation) =>
        new(
            Messunsicherheit.Domain.Models.UncertaintyMethodKind.GumGuf,
            new GumMeasurandDto(
                evaluation.Measurand.Symbol,
                evaluation.Measurand.Name,
                evaluation.Measurand.Unit,
                evaluation.Measurand.Value),
            evaluation.StandardUncertainty,
            evaluation.ExpandedUncertainty,
            evaluation.CoverageFactor,
            evaluation.EffectiveDegreesOfFreedom,
            evaluation.Equation,
            evaluation.SensitivityCoefficients
                .Select(s => new GumSensitivityDto(s.Symbol, s.Name, s.SensitivityCoefficient, s.EvaluationPoint))
                .ToList(),
            evaluation.UncertaintyBudget
                .Select(b => new GumBudgetEntryDto(
                    b.Symbol,
                    b.Name,
                    b.StandardUncertainty,
                    b.SensitivityCoefficient,
                    b.Contribution,
                    b.VarianceContribution,
                    b.VarianceSharePercent))
                .ToList(),
            evaluation.Warnings);

    private static MonteCarloRunResponse ToMonteCarloResponse(Messunsicherheit.Application.Gum.MonteCarloEvaluation evaluation) =>
        new(
            Messunsicherheit.Domain.Models.UncertaintyMethodKind.GumMonteCarlo,
            new GumMeasurandDto(
                evaluation.Measurand.Symbol,
                evaluation.Measurand.Name,
                evaluation.Measurand.Unit,
                evaluation.Measurand.Value),
            evaluation.Mean,
            evaluation.StandardUncertainty,
            evaluation.ExpandedUncertainty,
            new MonteCarloCoverageIntervalDto(evaluation.CoverageInterval95.Lower, evaluation.CoverageInterval95.Upper),
            evaluation.Quantile2_5,
            evaluation.Quantile97_5,
            evaluation.SampleCount,
            evaluation.Seed,
            evaluation.Equation,
            evaluation.Histogram
                .Select(b => new MonteCarloHistogramBinDto(b.LowerBound, b.UpperBound, b.Frequency))
                .ToList(),
            evaluation.Warnings);

    private static EvaluateCurveResponse ToCurveResponse(Messunsicherheit.Application.Analysis.UncertaintyCurveResult curve) =>
        new(
            curve.ProfileId,
            curve.ProfileVersion,
            curve.Unit,
            curve.Points
                .Select(p => new CurvePointDto(
                    p.X,
                    p.CombinedStandardUncertainty,
                    p.ExpandedUncertainty,
                    p.RelativeUncertaintyPercent))
                .ToList(),
            curve.Crossover is null
                ? null
                : new CurveCrossoverDto(curve.Crossover.X, curve.Crossover.AbsoluteValue, curve.Crossover.RelativeValue),
            new CurveFunctionSummaryDto(
                curve.FunctionSummary.AbsoluteExpression,
                curve.FunctionSummary.RelativeExpression,
                curve.FunctionSummary.AbsoluteConstantAcrossRange,
                curve.FunctionSummary.AbsoluteConstant,
                curve.FunctionSummary.RelativeNumeratorPercent),
            curve.Warnings);

    /// <summary>
    /// Liest den Request-Body und deserialisiert ihn mit <see cref="EngineSerialization.Options"/>.
    /// Eine fehlgeschlagene JSON-Deserialisierung wird in <see cref="JsonException"/>
    /// umgewandelt, die der <c>RunAsync</c>-Wrapper in eine <c>request.invalid_json</c>
    /// Engine-Response verpackt. Das ist wichtiger als die ASP.NET-eigene 400-Antwort,
    /// weil unsere CLI-Clients die Engine-Antwort konsistent parsen muessen.
    /// </summary>
    private static async Task<T?> ReadJsonAsync<T>(HttpContext ctx, CancellationToken cancellationToken) where T : class
    {
        try
        {
            return await JsonSerializer.DeserializeAsync<T>(ctx.Request.Body, EngineSerialization.Options, cancellationToken);
        }
        catch (JsonException ex)
        {
            throw new JsonException(ex.Message, ex);
        }
    }

    private static string ResolvePort(string[] args)
    {
        for (var i = 0; i < args.Length - 1; i++)
        {
            if (args[i] == "--http-port" && int.TryParse(args[i + 1], out var p))
            {
                return p.ToString();
            }
        }
        var envPort = Environment.GetEnvironmentVariable("ENGINE_HOST_HTTP_PORT");
        return !string.IsNullOrWhiteSpace(envPort) ? envPort : "5217";
    }

    /// <summary>
    /// Bind-Host fuer den Kestrel-Listener. Reihenfolge: <c>--http-host</c>-Arg,
    /// dann Umgebungsvariable <c>ENGINE_HOST_BIND</c>, sonst loopback-Default
    /// (127.0.0.1). Additiv und rueckwaertskompatibel: ohne Konfiguration bleibt
    /// das Verhalten loopback-only (Tauri-Sidecar, lokale Dev/Tests).
    /// </summary>
    private static string ResolveBindHost(string[] args)
    {
        for (var i = 0; i < args.Length - 1; i++)
        {
            if (args[i] == "--http-host" && !string.IsNullOrWhiteSpace(args[i + 1]))
            {
                return args[i + 1];
            }
        }
        var envHost = Environment.GetEnvironmentVariable("ENGINE_HOST_BIND");
        return !string.IsNullOrWhiteSpace(envHost) ? envHost : "127.0.0.1";
    }

    private static readonly DateTimeOffset ProcessStarted = DateTimeOffset.UtcNow;

    private static async Task RunAsync<T>(HttpContext ctx, Func<Task<EngineResponse<T>>> action) where T : class
    {
        try
        {
            var response = await action();
            var status = response.Error is null
                ? (int)HttpStatusCode.OK
                : response.Error.Code switch
                {
                    EngineErrorCodes.RequestInvalidJson => (int)HttpStatusCode.BadRequest,
                    EngineErrorCodes.ProjectInvalid => (int)HttpStatusCode.UnprocessableEntity,
                    EngineErrorCodes.CalculationFailed => (int)HttpStatusCode.UnprocessableEntity,
                    EngineErrorCodes.ProfileUnknown => (int)HttpStatusCode.NotFound,
                    EngineErrorCodes.ExportUnknownFormat => (int)HttpStatusCode.BadRequest,
                    EngineErrorCodes.MethodUnknown => (int)HttpStatusCode.NotFound,
                    EngineErrorCodes.ReferenceDirInvalid => (int)HttpStatusCode.BadRequest,
                    EngineErrorCodes.ProjectNotFound => (int)HttpStatusCode.NotFound,
                    EngineErrorCodes.ExportDirInvalid => (int)HttpStatusCode.BadRequest,
                    _ => (int)HttpStatusCode.InternalServerError
                };
            ctx.Response.StatusCode = status;
            ctx.Response.ContentType = "application/json; charset=utf-8";
            await JsonSerializer.SerializeAsync(ctx.Response.Body, response, EngineSerialization.Options, ctx.RequestAborted);
        }
        catch (JsonException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.BadRequest, EngineErrorCodes.RequestInvalidJson, ex.Message);
        }
        catch (Messunsicherheit.Domain.Gum.MonteCarloException ex)
        {
            // Monte Carlo (Welle 3): punktierter Code (mc.*) unveraendert weitergeben.
            await WriteErrorAsync(ctx, HttpStatusCode.UnprocessableEntity, ex.Code, ex.Message);
        }
        catch (Messunsicherheit.Domain.Gum.GumModelException ex)
        {
            // GUM-Modellvalidierung (Welle 2): punktierter Code unveraendert weitergeben.
            await WriteErrorAsync(ctx, HttpStatusCode.UnprocessableEntity, ex.Code, ex.Message);
        }
        catch (Messunsicherheit.Domain.Gum.GumExpressionException ex)
        {
            // GUM-Formelparser/-evaluator (Welle 2): punktierter Code unveraendert weitergeben.
            await WriteErrorAsync(ctx, HttpStatusCode.UnprocessableEntity, ex.Code, ex.Message);
        }
        catch (ProjectNotFoundException ex)
        {
            // Fehlende Projektdatei klar von unbekanntem Profil trennen.
            await WriteErrorAsync(ctx, HttpStatusCode.NotFound, EngineErrorCodes.ProjectNotFound, ex.Message);
        }
        catch (ExportDirectoryNotFoundException ex)
        {
            // Ungueltiges Export-Zielverzeichnis (nicht das Referenzverzeichnis).
            await WriteErrorAsync(ctx, HttpStatusCode.BadRequest, EngineErrorCodes.ExportDirInvalid, ex.Message);
        }
        catch (DirectoryNotFoundException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.BadRequest, EngineErrorCodes.ReferenceDirInvalid, ex.Message);
        }
        catch (NotSupportedException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.BadRequest, EngineErrorCodes.ExportUnknownFormat, ex.Message);
        }
        catch (ArgumentException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.BadRequest, EngineErrorCodes.RequestInvalidJson, ex.Message);
        }
        catch (FileNotFoundException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.NotFound, EngineErrorCodes.ProfileUnknown, ex.Message);
        }
        catch (InvalidOperationException ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.UnprocessableEntity, EngineErrorCodes.CalculationFailed, ex.Message);
        }
        catch (Exception ex)
        {
            await WriteErrorAsync(ctx, HttpStatusCode.InternalServerError, EngineErrorCodes.EngineInternal, ex.Message, ex);
        }
    }

    private static async Task WriteErrorAsync(HttpContext ctx, HttpStatusCode status, string code, string message, Exception? ex = null)
    {
        var details = ex is not null
            ? new Dictionary<string, object?> { ["type"] = ex.GetType().Name, ["stack"] = ex.StackTrace }
            : null;
        var response = EngineResponse<object>.Fail(new EngineError(code, message, details));
        ctx.Response.StatusCode = (int)status;
        ctx.Response.ContentType = "application/json; charset=utf-8";
        await JsonSerializer.SerializeAsync(ctx.Response.Body, response, EngineSerialization.Options, ctx.RequestAborted);
    }

    private sealed record LoadRequest(string Path);
    private sealed record LoadResponse(
        Messunsicherheit.Domain.Models.UncertaintyProject Project,
        string Path,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] UiMetadata? UiMetadata = null);
    private sealed record SaveRequest(
        Messunsicherheit.Domain.Models.UncertaintyProject Project,
        string Path,
        UiMetadata? UiMetadata = null);
    private sealed record SaveResponse(string Path, long Bytes);
}
