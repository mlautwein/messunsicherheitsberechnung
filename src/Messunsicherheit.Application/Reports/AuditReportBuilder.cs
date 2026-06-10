using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Reports;

public sealed class AuditReportBuilder
{
    public AuditReport Build(UncertaintyProject project, CalculationProfile profile, UncertaintyResult result)
    {
        var explanation = new CalculationExplanationService().Explain(result, profile);
        return new AuditReport
        {
            Project = project,
            Result = result,
            ProfileDisplayName = profile.DisplayName,
            ProfileBasis = profile.Basis,
            Trace = result.Trace,
            Warnings = result.Warnings,
            Explanation = explanation
        };
    }
}
