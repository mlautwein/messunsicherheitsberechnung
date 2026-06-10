using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Tests;

public sealed class StatisticsTests
{
    [Fact]
    public void SampleStandardDeviation_UsesNMinusOne()
    {
        var value = Statistics.SampleStandardDeviation([1.0, 2.0, 3.0]);

        Assert.Equal(1.0, value, precision: 12);
    }

    [Fact]
    public void PooledStandardDeviation_CombinesGroupsByDegreesOfFreedom()
    {
        var value = Statistics.PooledStandardDeviation([
            [10.0, 12.0, 14.0],
            [20.0, 22.0, 24.0]
        ]);

        Assert.Equal(2.0, value, precision: 12);
    }
}

