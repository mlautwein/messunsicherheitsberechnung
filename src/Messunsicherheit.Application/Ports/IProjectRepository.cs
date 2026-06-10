using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Ports;

public interface IProjectRepository
{
    Task<UncertaintyProject> LoadAsync(string path, CancellationToken cancellationToken = default);
    Task SaveAsync(string path, UncertaintyProject project, CancellationToken cancellationToken = default);
}

