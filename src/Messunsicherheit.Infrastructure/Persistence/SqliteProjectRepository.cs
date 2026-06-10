using System.Text.Json;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Domain.Models;
using Microsoft.Data.Sqlite;

namespace Messunsicherheit.Infrastructure.Persistence;

public sealed class SqliteProjectRepository : IProjectRepository
{
    public async Task<UncertaintyProject> LoadAsync(string path, CancellationToken cancellationToken = default)
    {
        await using var connection = new SqliteConnection(CreateConnectionString(path));
        await connection.OpenAsync(cancellationToken);
        await EnsureSchemaAsync(connection, cancellationToken);

        await using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT Json
            FROM ProjectDocuments
            ORDER BY ModifiedAt DESC
            LIMIT 1;
            """;

        var json = (string?)await command.ExecuteScalarAsync(cancellationToken);
        if (string.IsNullOrWhiteSpace(json))
        {
            throw new InvalidOperationException($"SQLite project store '{path}' does not contain a project.");
        }

        return JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)
            ?? throw new InvalidOperationException($"SQLite project store '{path}' contains invalid project JSON.");
    }

    public async Task SaveAsync(string path, UncertaintyProject project, CancellationToken cancellationToken = default)
    {
        var directory = Path.GetDirectoryName(path);
        if (!string.IsNullOrWhiteSpace(directory))
        {
            Directory.CreateDirectory(directory);
        }

        await using var connection = new SqliteConnection(CreateConnectionString(path));
        await connection.OpenAsync(cancellationToken);
        await EnsureSchemaAsync(connection, cancellationToken);

        var json = JsonSerializer.Serialize(project, JsonSerialization.Options);
        await using var command = connection.CreateCommand();
        command.CommandText = """
            INSERT INTO ProjectDocuments (Id, Name, Json, ModifiedAt)
            VALUES ($id, $name, $json, $modifiedAt)
            ON CONFLICT(Id) DO UPDATE SET
                Name = excluded.Name,
                Json = excluded.Json,
                ModifiedAt = excluded.ModifiedAt;
            """;
        command.Parameters.AddWithValue("$id", project.Id.ToString("D"));
        command.Parameters.AddWithValue("$name", project.Name);
        command.Parameters.AddWithValue("$json", json);
        command.Parameters.AddWithValue("$modifiedAt", project.ModifiedAt.UtcDateTime.ToString("O"));
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static async Task EnsureSchemaAsync(SqliteConnection connection, CancellationToken cancellationToken)
    {
        await using var command = connection.CreateCommand();
        command.CommandText = """
            CREATE TABLE IF NOT EXISTS ProjectDocuments (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Json TEXT NOT NULL,
                ModifiedAt TEXT NOT NULL
            );
            """;
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    private static string CreateConnectionString(string path)
    {
        return new SqliteConnectionStringBuilder
        {
            DataSource = path
        }.ToString();
    }
}
