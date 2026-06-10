using Messunsicherheit.Domain.Formulas.Strategies;

namespace Messunsicherheit.Domain.Formulas;

public interface IUncertaintyFormulaSet
{
    IFormula<SampleStandardDeviationInput, StandardUncertaintyEstimate> SampleStandardDeviation { get; }
    IFormula<PooledStandardDeviationInput, StandardUncertaintyEstimate> PooledStandardDeviation { get; }
    IFormula<RangeStandardDeviationInput, StandardUncertaintyEstimate> RangeStandardDeviation { get; }
    IFormula<SingleReferenceBiasInput, BiasEstimate> SingleReferenceBias { get; }
    IFormula<MultipleReferenceBiasInput, BiasEstimate> MultipleReferenceBias { get; }
    IFormula<CombinedStandardUncertaintyInput, StandardUncertaintyEstimate> CombinedStandardUncertainty { get; }
    IFormula<ResidualStandardUncertaintyInput, StandardUncertaintyEstimate> ResidualStandardUncertainty { get; }
    IFormula<ExpandedUncertaintyInput, ExpandedUncertaintyEstimate> ExpandedUncertainty { get; }
    IFormula<RelativeUncertaintyInput, RelativeUncertaintyEstimate> RelativeUncertainty { get; }
}

public sealed class DefaultUncertaintyFormulaSet : IUncertaintyFormulaSet
{
    public IFormula<SampleStandardDeviationInput, StandardUncertaintyEstimate> SampleStandardDeviation { get; } = new SampleStandardDeviationFormula();
    public IFormula<PooledStandardDeviationInput, StandardUncertaintyEstimate> PooledStandardDeviation { get; } = new PooledStandardDeviationFormula();
    public IFormula<RangeStandardDeviationInput, StandardUncertaintyEstimate> RangeStandardDeviation { get; } = new RangeStandardDeviationFormula();
    public IFormula<SingleReferenceBiasInput, BiasEstimate> SingleReferenceBias { get; } = new SingleReferenceBiasFormula();
    public IFormula<MultipleReferenceBiasInput, BiasEstimate> MultipleReferenceBias { get; } = new MultipleReferenceBiasFormula();
    public IFormula<CombinedStandardUncertaintyInput, StandardUncertaintyEstimate> CombinedStandardUncertainty { get; } = new CombinedStandardUncertaintyFormula();
    public IFormula<ResidualStandardUncertaintyInput, StandardUncertaintyEstimate> ResidualStandardUncertainty { get; } = new ResidualStandardUncertaintyFormula();
    public IFormula<ExpandedUncertaintyInput, ExpandedUncertaintyEstimate> ExpandedUncertainty { get; } = new ExpandedUncertaintyFormula();
    public IFormula<RelativeUncertaintyInput, RelativeUncertaintyEstimate> RelativeUncertainty { get; } = new RelativeUncertaintyFormula();
}

