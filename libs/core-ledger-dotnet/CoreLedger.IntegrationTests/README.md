# CoreLedger Integration Tests

This project contains integration tests for the CoreLedger application, including tests that require external services and API keys.

## Running Integration Tests

### Basic Command
```bash
# Run all integration tests
nx run core-ledger-dotnet:test:integration

# Run specific test class
nx run core-ledger-dotnet:test:integration --filter "FullyQualifiedName~ClaudeLlmServiceIntegrationTests"
```

## Tests Requiring API Keys

Some integration tests require external API keys to run. These tests use the `[RequiresApiKeyFact]` attribute, which automatically:
- **Skips tests** when the required environment variable is not set
- **Runs tests** when the environment variable is available

### Example: Anthropic API Tests

Tests in `ClaudeLlmServiceIntegrationTests` require the `ANTHROPIC_API_KEY` environment variable:

```bash
# Set the API key (in your shell profile or .env file)
export ANTHROPIC_API_KEY="sk-ant-..."

# Run the tests - they will execute automatically
nx run core-ledger-dotnet:test:integration --filter "FullyQualifiedName~ClaudeLlmServiceIntegrationTests"
```

Without the API key, these tests will be automatically skipped:
```bash
# Unset the key
unset ANTHROPIC_API_KEY

# Tests will skip automatically
nx run core-ledger-dotnet:test:integration --filter "FullyQualifiedName~ClaudeLlmServiceIntegrationTests"
# Output: 3 Passed, 4 Skipped
```

## Creating New API-Key-Dependent Tests

To create a new test that requires an API key:

```csharp
using CoreLedger.IntegrationTests.Attributes;

public class MyServiceIntegrationTests
{
    // Test will skip if ANTHROPIC_API_KEY is not set
    [RequiresApiKeyFact]
    public async Task MyTest_WithRealApi()
    {
        // Test implementation
    }

    // For different environment variables
    [RequiresApiKeyFact("MY_CUSTOM_API_KEY")]
    public async Task MyTest_WithCustomKey()
    {
        // Test implementation
    }
}
```

## CI/CD Configuration

In CI/CD pipelines where you don't want to run tests requiring API keys:
- Simply don't set the environment variable
- Tests will automatically skip
- No need to modify test filters or build configuration

To run these tests in CI/CD:
```yaml
# GitHub Actions example
- name: Run integration tests with API keys
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
  run: nx run core-ledger-dotnet:test:integration
```

## Test Categories

| Test Type | Attribute | Requirements |
|-----------|-----------|--------------|
| Unit tests | `[Fact]` | None |
| Retry/mock tests | `[Fact]` | None (uses mock HTTP handlers) |
| API integration | `[RequiresApiKeyFact]` | Environment variable must be set |
| Database integration | `[Fact]` | Testcontainers (automatic) |

## Custom Attributes

### RequiresApiKeyFactAttribute

Located in `Attributes/RequiresApiKeyFactAttribute.cs`:
- Extends xUnit's `FactAttribute`
- Checks for environment variable at test discovery time
- Provides clear skip message indicating which variable is missing
- Reusable for any environment variable-dependent test

### Usage

```csharp
// Default: checks ANTHROPIC_API_KEY
[RequiresApiKeyFact]

// Custom environment variable
[RequiresApiKeyFact("OPENAI_API_KEY")]

// With test name
[RequiresApiKeyFact]
public async Task MyApiTest_ReturnsExpectedResult()
```

## Best Practices

1. **Always use `[RequiresApiKeyFact]`** for tests requiring external API keys
2. **Don't hardcode API keys** in test code or configuration files
3. **Keep API key costs low** by using minimal tokens in tests
4. **Mock when possible** - only use real APIs when necessary
5. **Document requirements** in test class summary comments
