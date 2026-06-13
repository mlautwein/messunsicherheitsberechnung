using Messunsicherheit.Domain.Models;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// P0 Datenverlust-Stopp: haertet das Projekt-Speichern ab. Prueft den atomaren
/// Replace, die .bak-Sicherung der Vorgaengerversion und dass ein Schreibfehler
/// die Originaldatei nicht zerstoert. Reine IO-Tests — keine Rechenkern-Semantik.
/// </summary>
public sealed class EngineServiceSaveTests
{
    private static EngineService NewEngine() => new(EngineApiPaths.FormulaDir);

    private static Task<UncertaintyProject> LoadExampleAsync() =>
        NewEngine().LoadProjectAsync(EngineApiPaths.ExampleProjectPath, CancellationToken.None);

    [Fact]
    public async Task SaveProject_NewFile_WritesProjectWithoutTempOrBackupArtifacts()
    {
        var engine = NewEngine();
        var project = await LoadExampleAsync();
        var dir = NewTempDir();
        var target = Path.Combine(dir, "project.json");
        try
        {
            await engine.SaveProjectAsync(project, target, CancellationToken.None);

            Assert.True(File.Exists(target));
            var reloaded = await engine.LoadProjectAsync(target, CancellationToken.None);
            Assert.Equal(project.CalculationProfileId, reloaded.CalculationProfileId);
            // Neue Datei: keine .bak, und keine zurueckgebliebene Temp-Datei.
            Assert.False(File.Exists(target + ".bak"));
            Assert.Empty(Directory.GetFiles(dir, "*.tmp"));
        }
        finally
        {
            TryDeleteDir(dir);
        }
    }

    [Fact]
    public async Task SaveProject_Overwrite_BacksUpPreviousVersionAndReplacesAtomically()
    {
        var engine = NewEngine();
        var project = await LoadExampleAsync();
        var dir = NewTempDir();
        var target = Path.Combine(dir, "project.json");
        try
        {
            const string oldContent = "{\"old\":true}";
            await File.WriteAllTextAsync(target, oldContent);

            await engine.SaveProjectAsync(project, target, CancellationToken.None);

            // Ziel haelt jetzt das echte Projekt ...
            var reloaded = await engine.LoadProjectAsync(target, CancellationToken.None);
            Assert.Equal(project.CalculationProfileId, reloaded.CalculationProfileId);
            // ... und die Vorgaengerversion liegt unveraendert in der .bak.
            Assert.True(File.Exists(target + ".bak"));
            Assert.Equal(oldContent, await File.ReadAllTextAsync(target + ".bak"));
            Assert.Empty(Directory.GetFiles(dir, "*.tmp"));
        }
        finally
        {
            TryDeleteDir(dir);
        }
    }

    [Fact]
    public async Task SaveProject_WriteFailure_LeavesOriginalIntact()
    {
        // Ein schreibgeschuetztes Verzeichnis ist nur unter Unix deterministisch
        // (Windows-ACLs verhindern das Anlegen der Temp-Datei nicht zuverlaessig).
        if (OperatingSystem.IsWindows())
        {
            return;
        }

        var engine = NewEngine();
        var project = await LoadExampleAsync();
        var dir = NewTempDir();
        var target = Path.Combine(dir, "project.json");
        const string original = "{\"keep\":\"me\"}";
        await File.WriteAllTextAsync(target, original);
        try
        {
            // Nur Lesen/Ausfuehren -> die Temp-Datei kann nicht erstellt werden.
            File.SetUnixFileMode(
                dir,
                UnixFileMode.UserRead | UnixFileMode.UserExecute |
                UnixFileMode.GroupRead | UnixFileMode.GroupExecute |
                UnixFileMode.OtherRead | UnixFileMode.OtherExecute);

            await Assert.ThrowsAnyAsync<Exception>(
                () => engine.SaveProjectAsync(project, target, CancellationToken.None));

            // Schreibrechte zuruecksetzen und pruefen: Original unveraendert, keine Reste.
            RestoreWritable(dir);
            Assert.Equal(original, await File.ReadAllTextAsync(target));
            Assert.Empty(Directory.GetFiles(dir, "*.tmp"));
            Assert.False(File.Exists(target + ".bak"));
        }
        finally
        {
            RestoreWritable(dir);
            TryDeleteDir(dir);
        }
    }

    [Fact]
    public async Task SaveProject_WithUiMetadata_RoundTripsValues()
    {
        var engine = NewEngine();
        var project = await LoadExampleAsync();
        var dir = NewTempDir();
        var target = Path.Combine(dir, "project.json");
        try
        {
            var meta = new UiMetadata("Beschreibung X", "Bemerkung Y");
            await engine.SaveProjectAsync(project, target, CancellationToken.None, meta);

            var (reloaded, reloadedMeta) = await engine.LoadProjectWithMetadataAsync(target, CancellationToken.None);
            Assert.Equal(project.CalculationProfileId, reloaded.CalculationProfileId);
            Assert.NotNull(reloadedMeta);
            Assert.Equal("Beschreibung X", reloadedMeta!.Description);
            Assert.Equal("Bemerkung Y", reloadedMeta.Remarks);
        }
        finally
        {
            TryDeleteDir(dir);
        }
    }

    [Fact]
    public async Task SaveProject_GumPreparationFields_RoundTrip()
    {
        var engine = NewEngine();
        var project = (await LoadExampleAsync()) with
        {
            MethodKind = UncertaintyMethodKind.Hybrid,
            AdditionalComponents =
            [
                new AdditionalUncertaintyComponent
                {
                    Name = "Thermometer",
                    StandardUncertainty = 0.01,
                    Unit = "mg/L",
                    Distribution = "normal",
                    Divisor = 2,
                    DegreesOfFreedom = 15,
                    Source = "Kalibrierschein"
                }
            ]
        };
        var dir = NewTempDir();
        var target = Path.Combine(dir, "gum-prep-project.json");
        try
        {
            await engine.SaveProjectAsync(project, target, CancellationToken.None);

            var reloaded = await engine.LoadProjectAsync(target, CancellationToken.None);
            Assert.Equal(UncertaintyMethodKind.Hybrid, reloaded.MethodKind);
            var component = Assert.Single(reloaded.AdditionalComponents);
            Assert.Equal("normal", component.Distribution);
            Assert.Equal(2, component.Divisor);
            Assert.Equal(15, component.DegreesOfFreedom);
        }
        finally
        {
            TryDeleteDir(dir);
        }
    }

    [Fact]
    public async Task LoadProject_LegacyFileWithoutUiMetadata_ReturnsNullMetadata()
    {
        // Abwaertskompatibilitaet: ein vor P1 gespeichertes Projekt (ohne uiMetadata)
        // muss weiterhin laden und liefert null als Metadaten.
        var engine = NewEngine();
        var (project, meta) = await engine.LoadProjectWithMetadataAsync(
            EngineApiPaths.ExampleProjectPath, CancellationToken.None);
        Assert.NotNull(project);
        Assert.Null(meta);
    }

    private static string NewTempDir()
    {
        var dir = Path.Combine(Path.GetTempPath(), $"save-atomic-{Guid.NewGuid():N}");
        Directory.CreateDirectory(dir);
        return dir;
    }

    private static void RestoreWritable(string dir)
    {
        if (OperatingSystem.IsWindows())
        {
            return;
        }
        try
        {
            File.SetUnixFileMode(dir, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
        }
        catch
        {
            // best effort
        }
    }

    private static void TryDeleteDir(string dir)
    {
        try { Directory.Delete(dir, recursive: true); } catch { /* best effort */ }
    }
}
