using Messunsicherheit.Application.Ports;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Application.UseCases;

public sealed class CalculateUncertaintyUseCase
{
    private readonly ICalculationProfileRepository _profiles;
    private readonly IUncertaintyCalculator _calculator;

    public CalculateUncertaintyUseCase(ICalculationProfileRepository profiles, IUncertaintyCalculator calculator)
    {
        _profiles = profiles;
        _calculator = calculator;
    }

    public async Task<UncertaintyResult> ExecuteAsync(
        UncertaintyProject project,
        CancellationToken cancellationToken = default)
    {
        var profile = await _profiles.LoadAsync(project.CalculationProfileId, cancellationToken);
        return _calculator.Calculate(project, profile);
    }
}

