using Xunit;

namespace CoreLedger.IntegrationTests.Attributes;

/// <summary>
/// Custom Fact attribute that conditionally skips tests based on environment variable availability.
/// Tests will only run if the required environment variable is set.
/// </summary>
public class RequiresApiKeyFactAttribute : FactAttribute
{
    private readonly string _environmentVariable;

    public RequiresApiKeyFactAttribute(string environmentVariable = "ANTHROPIC_API_KEY")
    {
        _environmentVariable = environmentVariable;

        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(_environmentVariable)))
        {
            Skip = $"Skipped: {_environmentVariable} environment variable not set";
        }
    }
}
