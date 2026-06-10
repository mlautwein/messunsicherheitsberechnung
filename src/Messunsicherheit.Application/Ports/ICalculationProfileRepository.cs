using Messunsicherheit.Domain.Formulas;

namespace Messunsicherheit.Application.Ports;

public interface ICalculationProfileRepository
{
    Task<CalculationProfile> LoadAsync(string profileId, CancellationToken cancellationToken = default);
}

