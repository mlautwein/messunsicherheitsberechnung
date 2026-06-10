using System.Text.Json;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Infrastructure.Persistence;

public sealed class JsonProjectRepository : IProjectRepository
{
    public async Task<UncertaintyProject> LoadAsync(string path, CancellationToken cancellationToken = default)
    {
        await using var stream = File.OpenRead(path);
        var project = await JsonSerializer.DeserializeAsync<UncertaintyProject>(
            stream,
            JsonSerialization.Options,
            cancellationToken);

        return project ?? throw new InvalidOperationException($"Project file '{path}' is empty or invalid.");
    }

    public async Task SaveAsync(string path, UncertaintyProject project, CancellationToken cancellationToken = default)
    {
        var directory = Path.GetDirectoryName(path);
        if (!string.IsNullOrWhiteSpace(directory))
        {
            Directory.CreateDirectory(directory);
        }

        await using var stream = File.Create(path);
        await JsonSerializer.SerializeAsync(stream, project, JsonSerialization.Options, cancellationToken);
    }
}

