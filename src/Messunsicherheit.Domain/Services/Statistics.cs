namespace Messunsicherheit.Domain.Services;

public static class Statistics
{
    public static double Mean(IReadOnlyList<double> values)
    {
        if (values.Count == 0)
        {
            throw new ArgumentException("At least one value is required.", nameof(values));
        }

        return values.Average();
    }

    public static double SampleStandardDeviation(IReadOnlyList<double> values)
    {
        if (values.Count < 2)
        {
            throw new ArgumentException("At least two values are required.", nameof(values));
        }

        var mean = Mean(values);
        var sumOfSquares = values.Sum(value => Math.Pow(value - mean, 2));
        return Math.Sqrt(sumOfSquares / (values.Count - 1));
    }

    public static double PooledStandardDeviation(IReadOnlyList<IReadOnlyList<double>> groups)
    {
        var validGroups = groups.Where(group => group.Count >= 2).ToList();
        if (validGroups.Count == 0)
        {
            throw new ArgumentException("At least one group with two values is required.", nameof(groups));
        }

        var numerator = validGroups.Sum(group =>
        {
            var standardDeviation = SampleStandardDeviation(group);
            return (group.Count - 1) * Math.Pow(standardDeviation, 2);
        });
        var denominator = validGroups.Sum(group => group.Count - 1);
        return Math.Sqrt(numerator / denominator);
    }

    public static double RootSumOfSquares(IEnumerable<double> values)
    {
        return Math.Sqrt(values.Sum(value => Math.Pow(value, 2)));
    }
}

