using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Prueft, dass ResolveBindHost den Default-Loopback-Bind beibehält und
/// über --http-host-Arg bzw. ENGINE_HOST_BIND-Env überschreibbar ist.
/// Die WebApplication wird nie gestartet (nur Build), daher kein Port-Konflikt.
/// In derselben Collection wie EngineApiHttpTests, um Env-Var-Interferenz
/// bei paralleler Ausfuehrung zu verhindern.
/// </summary>
[Collection("EngineHostSerial")]
public sealed class HttpHostBindTests
{
    private static readonly string FormulaDir = Path.GetTempPath();

    [Fact]
    public async Task Build_NoArgs_BindsToLoopback()
    {
        await using var app = HttpHost.Build(["--http-port", "19990"], FormulaDir, out var url);
        Assert.StartsWith("http://127.0.0.1:", url);
    }

    [Fact]
    public async Task Build_HttpHostArg_OverridesBindHost()
    {
        await using var app = HttpHost.Build(["--http-port", "19991", "--http-host", "0.0.0.0"], FormulaDir, out var url);
        Assert.StartsWith("http://0.0.0.0:", url);
    }

    [Fact]
    public async Task Build_EnvVar_OverridesBindHost()
    {
        Environment.SetEnvironmentVariable("ENGINE_HOST_BIND", "0.0.0.0");
        try
        {
            await using var app = HttpHost.Build(["--http-port", "19992"], FormulaDir, out var url);
            Assert.StartsWith("http://0.0.0.0:", url);
        }
        finally
        {
            Environment.SetEnvironmentVariable("ENGINE_HOST_BIND", null);
        }
    }

    [Fact]
    public async Task Build_ArgTakesPrecedenceOverEnv()
    {
        Environment.SetEnvironmentVariable("ENGINE_HOST_BIND", "192.168.1.100");
        try
        {
            await using var app = HttpHost.Build(["--http-port", "19993", "--http-host", "0.0.0.0"], FormulaDir, out var url);
            Assert.StartsWith("http://0.0.0.0:", url);
        }
        finally
        {
            Environment.SetEnvironmentVariable("ENGINE_HOST_BIND", null);
        }
    }
}
