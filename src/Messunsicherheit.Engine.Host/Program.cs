using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Engine.Host;

public static class Program
{
    public static async Task<int> Main(string[] args)
    {
        var formulaDirectory = ResolveFormulaDirectory(args);
        var oneShot = HasFlag(args, "--cli") || HasFlag(args, "--one-shot");
        var oneShotMethod = ResolveOneShotMethod(args);

        var app = HttpHost.Build(args, formulaDirectory, out var url);

        if (oneShot && oneShotMethod is null)
        {
            await Console.Error.WriteLineAsync($"--cli erfordert ein Methoden-Argument (z. B. --cli calculate).");
            return 1;
        }

        // Listener starten (blockiert).
        var runTask = app.RunAsync();

        if (!oneShot)
        {
            await Console.Error.WriteLineAsync($"[engine] listening on {url}");
            await runTask;
            return 0;
        }

        // One-Shot: auf Bereitschaft warten, dann POST an eigenen Listener.
        await WaitForReadyAsync(url);

        var requestJson = await Console.In.ReadToEndAsync();
        if (string.IsNullOrWhiteSpace(requestJson))
        {
            await Console.Error.WriteLineAsync($"[engine] keine Eingabe auf stdin.");
            Environment.Exit(1);
        }

        var response = await PostToSelfAsync(url, oneShotMethod!, requestJson);
        Console.Out.Write(response);
        await Console.Out.FlushAsync();

        // Engine nach One-Shot beenden.
        appLifetimeStop(app);
        try { await runTask; } catch { /* beim Beenden ok */ }
        return 0;
    }

    private static void appLifetimeStop(WebApplication app)
    {
        try
        {
            var lifetime = app.Services.GetService(typeof(IHostApplicationLifetime)) as IHostApplicationLifetime;
            lifetime?.StopApplication();
        }
        catch
        {
            // Fallback: TaskCancel.
        }
    }

    private static async Task<string> PostToSelfAsync(string baseUrl, string method, string body)
    {
        using var http = new HttpClient { BaseAddress = new Uri(baseUrl) };
        HttpResponseMessage response;
        try
        {
            var content = new StringContent(body, Encoding.UTF8, "application/json");
            response = await http.PostAsync($"/v1/{method}", content);
        }
        catch (Exception ex)
        {
            var err = EngineResponse<object>.Fail(new EngineError(EngineErrorCodes.EngineInternal, ex.Message));
            return JsonSerializer.Serialize(err, EngineSerialization.Options);
        }

        await using var stream = await response.Content.ReadAsStreamAsync();
        using var doc = await JsonDocument.ParseAsync(stream);
        return doc.RootElement.GetRawText();
    }

    private static async Task WaitForReadyAsync(string baseUrl)
    {
        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };
        var sw = Stopwatch.StartNew();
        while (sw.Elapsed < TimeSpan.FromSeconds(5))
        {
            try
            {
                var resp = await http.GetAsync($"{baseUrl}/health");
                if (resp.IsSuccessStatusCode) return;
            }
            catch
            {
                await Task.Delay(50);
            }
        }
        throw new TimeoutException("Engine-Listener wurde nicht rechtzeitig bereit.");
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
            "validate" => "validate",
            "export-report" => "reports:export",
            "load" => "projects:load",
            "save" => "projects:save",
            _ => null
        };
    }
}
