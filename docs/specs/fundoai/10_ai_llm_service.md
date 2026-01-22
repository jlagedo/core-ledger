# Slice 10: LLM Service (Claude Integration)

## Objective

Create a service for generating contextual tips using Claude (Anthropic) with structured JSON output.

## Scope

- LLM provider interface and Claude implementation
- Prompt templates for Brazilian fund administration tips
- Structured JSON output parsing
- Rate limiting and error handling
- Fallback configuration

## Technical Details

### Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/ILlmService.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface ILlmService
{
    Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default);

    Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class;
}

public record LlmResponse(string Content, int InputTokens, int OutputTokens);

public record LlmOptions
{
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public string? Model { get; init; }
}
```

### Configuration

```csharp
// CoreLedger.Infrastructure/Options/ClaudeOptions.cs
namespace CoreLedger.Infrastructure.Options;

public class ClaudeOptions
{
    public const string Section = "Claude";

    public required string ApiKey { get; init; }
    public string Model { get; init; } = "claude-haiku-4-5-20251001";
    public int MaxTokens { get; init; } = 1024;
    public double Temperature { get; init; } = 0.7;
    public int TimeoutSeconds { get; init; } = 30;
    public int MaxRetries { get; init; } = 2;
}
```

```json
// appsettings.json
{
  "Claude": {
    "ApiKey": "${ANTHROPIC_API_KEY}",
    "Model": "claude-haiku-4-5-20251001",
    "MaxTokens": 1024,
    "Temperature": 0.7,
    "TimeoutSeconds": 30,
    "MaxRetries": 2
  }
}
```

### Claude Implementation

```csharp
// CoreLedger.Infrastructure/Services/ClaudeLlmService.cs
namespace CoreLedger.Infrastructure.Services;

using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Polly;
using Polly.Retry;

public class ClaudeLlmService : ILlmService
{
    private readonly HttpClient _httpClient;
    private readonly ClaudeOptions _options;
    private readonly ILogger<ClaudeLlmService> _logger;
    private readonly AsyncRetryPolicy<HttpResponseMessage> _retryPolicy;

    private const string AnthropicApiUrl = "https://api.anthropic.com/v1/messages";
    private const string AnthropicVersion = "2023-06-01";

    public ClaudeLlmService(
        HttpClient httpClient,
        IOptions<ClaudeOptions> options,
        ILogger<ClaudeLlmService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;

        _httpClient.DefaultRequestHeaders.Add("x-api-key", _options.ApiKey);
        _httpClient.DefaultRequestHeaders.Add("anthropic-version", AnthropicVersion);
        _httpClient.Timeout = TimeSpan.FromSeconds(_options.TimeoutSeconds);

        _retryPolicy = Policy
            .HandleResult<HttpResponseMessage>(r => r.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
            .WaitAndRetryAsync(
                _options.MaxRetries,
                retryAttempt => TimeSpan.FromSeconds(Math.Pow(2, retryAttempt)),
                (outcome, timespan, retryCount, context) =>
                {
                    _logger.LogWarning(
                        "Claude API rate limited. Retry {RetryCount} after {Delay}s",
                        retryCount,
                        timespan.TotalSeconds);
                });
    }

    public async Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default)
    {
        options ??= new LlmOptions();

        var request = new
        {
            model = options.Model ?? _options.Model,
            max_tokens = options.MaxTokens > 0 ? options.MaxTokens : _options.MaxTokens,
            system = systemPrompt,
            messages = new[]
            {
                new { role = "user", content = userPrompt }
            },
            temperature = options.Temperature
        };

        _logger.LogDebug(
            "Sending request to Claude: model={Model}, max_tokens={MaxTokens}",
            request.model,
            request.max_tokens);

        var response = await _retryPolicy.ExecuteAsync(async () =>
            await _httpClient.PostAsJsonAsync(AnthropicApiUrl, request, ct));

        response.EnsureSuccessStatusCode();

        var result = await response.Content.ReadFromJsonAsync<ClaudeApiResponse>(ct);

        if (result?.Content is null || result.Content.Count == 0)
        {
            throw new InvalidOperationException("Claude returned empty response");
        }

        var textContent = result.Content.FirstOrDefault(c => c.Type == "text")?.Text
            ?? throw new InvalidOperationException("Claude returned no text content");

        _logger.LogDebug(
            "Claude response: {InputTokens} input, {OutputTokens} output tokens",
            result.Usage.InputTokens,
            result.Usage.OutputTokens);

        return new LlmResponse(textContent, result.Usage.InputTokens, result.Usage.OutputTokens);
    }

    public async Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class
    {
        // Enhance system prompt to request JSON output
        var jsonSystemPrompt = systemPrompt + "\n\nIMPORTANT: Respond ONLY with valid JSON. Do not include any text before or after the JSON.";

        var response = await GenerateAsync(jsonSystemPrompt, userPrompt, options, ct);

        try
        {
            var json = ExtractJson(response.Content);
            return JsonSerializer.Deserialize<T>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Failed to parse Claude response as JSON: {Content}", response.Content);
            return null;
        }
    }

    private static string ExtractJson(string content)
    {
        // Handle markdown code blocks
        var match = Regex.Match(content, @"```(?:json)?\s*([\s\S]*?)```");
        if (match.Success)
        {
            return match.Groups[1].Value.Trim();
        }

        // Try to find JSON object or array
        var objectStart = content.IndexOf('{');
        var arrayStart = content.IndexOf('[');

        int start;
        char endChar;

        if (objectStart >= 0 && (arrayStart < 0 || objectStart < arrayStart))
        {
            start = objectStart;
            endChar = '}';
        }
        else if (arrayStart >= 0)
        {
            start = arrayStart;
            endChar = ']';
        }
        else
        {
            return content;
        }

        var end = content.LastIndexOf(endChar);
        if (end > start)
        {
            return content.Substring(start, end - start + 1);
        }

        return content;
    }

    // Claude API Response DTOs
    private record ClaudeApiResponse(
        string Id,
        string Type,
        string Role,
        List<ContentBlock> Content,
        string Model,
        string StopReason,
        UsageInfo Usage);

    private record ContentBlock(string Type, string Text);

    private record UsageInfo(int InputTokens, int OutputTokens);
}
```

### Prompt Templates

```csharp
// CoreLedger.Application/Assistente/Prompts/DicasPromptTemplate.cs
namespace CoreLedger.Application.Assistente.Prompts;

using System.Text;

public static class DicasPromptTemplate
{
    public const string SystemPrompt = """
        Você é um assistente especializado em fundos de investimento brasileiros, com profundo conhecimento em:
        - Resolução CVM 175 e suas atualizações
        - Código ANBIMA de Regulação e Melhores Práticas
        - Práticas de mercado para gestão de fundos
        - Tributação de fundos (come-cotas, IOF, IR)
        - Estruturação de classes e subclasses

        ## Sua Tarefa
        Forneça 2-3 dicas práticas e acionáveis para otimizar a configuração do fundo durante o cadastro.

        ## Regras
        1. Cada dica deve ser prática e imediatamente aplicável
        2. Use linguagem clara e profissional em português brasileiro
        3. Use **negrito** para destacar termos importantes
        4. NÃO faça validações de regras - apenas sugestões de otimização
        5. Foque em melhores práticas reconhecidas pelo mercado
        6. Quando citar regulamentação, seja específico (ex: "Art. 15 da Resolução CVM 175")
        7. Considere o tipo de fundo e público-alvo nas recomendações

        ## Tipos de Dica
        - referencia: Citação de regulamentação ou norma
        - sugestao: Recomendação de melhoria ou otimização
        - alerta: Ponto de atenção importante
        - informacao: Dado informativo relevante

        ## Formato de Resposta (JSON)
        {
          "dicas": [
            {
              "tipo": "referencia|sugestao|alerta|informacao",
              "titulo": "Título curto e descritivo (máx 50 caracteres)",
              "conteudo": "Conteúdo da dica com formatação markdown",
              "fonte": "Nome do documento ou norma, seção específica (opcional)"
            }
          ]
        }
        """;

    public static string BuildUserPrompt(
        int etapa,
        string? tipoFundo,
        string? classificacaoCvm,
        string? publicoAlvo,
        Dictionary<string, object>? contextoFormulario)
    {
        var builder = new StringBuilder();

        builder.AppendLine("## Contexto do Fundo em Cadastro");
        builder.AppendLine($"- Etapa atual: {etapa} ({GetEtapaLabel(etapa)})");

        if (!string.IsNullOrEmpty(tipoFundo))
            builder.AppendLine($"- Tipo de Fundo: {tipoFundo}");
        if (!string.IsNullOrEmpty(classificacaoCvm))
            builder.AppendLine($"- Classificação CVM: {classificacaoCvm}");
        if (!string.IsNullOrEmpty(publicoAlvo))
            builder.AppendLine($"- Público Alvo: {publicoAlvo}");

        if (contextoFormulario?.Any() == true)
        {
            builder.AppendLine("\n## Valores Já Preenchidos");
            foreach (var (key, value) in contextoFormulario)
            {
                if (value is not null && !string.IsNullOrEmpty(value.ToString()))
                    builder.AppendLine($"- {FormatFieldName(key)}: {value}");
            }
        }

        builder.AppendLine($"\n## Solicitação");
        builder.AppendLine($"Forneça dicas relevantes para a etapa **{GetEtapaLabel(etapa)}** considerando o contexto acima.");
        builder.AppendLine("Responda em formato JSON conforme especificado.");

        return builder.ToString();
    }

    private static string GetEtapaLabel(int etapa) => etapa switch
    {
        1 => "Identificação",
        2 => "Classificação",
        3 => "Características",
        4 => "Parâmetros da Cota",
        5 => "Taxas",
        6 => "Prazos",
        7 => "Classes",
        8 => "Revisão",
        _ => "Fundo"
    };

    private static string FormatFieldName(string fieldName)
    {
        // Convert camelCase to readable format
        return System.Text.RegularExpressions.Regex.Replace(
            fieldName,
            "([a-z])([A-Z])",
            "$1 $2"
        ).ToLower();
    }
}
```

### Response Model

```csharp
// CoreLedger.Application/Assistente/DTOs/LlmDicasResponse.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record LlmDicasResponse
{
    public required IReadOnlyList<LlmDica> Dicas { get; init; }
}

public record LlmDica
{
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public string? Fonte { get; init; }
}
```

### Dependency Injection

```csharp
// In DI configuration (e.g., Program.cs or extension method)
public static IServiceCollection AddClaudeLlmService(
    this IServiceCollection services,
    IConfiguration configuration)
{
    services.Configure<ClaudeOptions>(configuration.GetSection(ClaudeOptions.Section));

    services.AddHttpClient<ILlmService, ClaudeLlmService>(client =>
    {
        client.DefaultRequestHeaders.Add("Accept", "application/json");
    });

    return services;
}
```

## Acceptance Criteria

- [ ] ILlmService interface defined with both generation methods
- [ ] ClaudeLlmService implementation using Anthropic API
- [ ] Configuration via appsettings.json with API key from environment
- [ ] Structured JSON output support with extraction
- [ ] Retry policy for rate limiting (429 responses)
- [ ] Token usage logging
- [ ] JSON extraction from markdown blocks
- [ ] Error handling for parsing failures
- [ ] DicasPromptTemplate with Portuguese prompts
- [ ] LlmDicasResponse DTO for parsing

## Test Plan

### Unit Tests

```csharp
public class ClaudeLlmServiceTests
{
    [Theory]
    [InlineData("```json\n{\"key\": \"value\"}\n```", "{\"key\": \"value\"}")]
    [InlineData("Here's the JSON: {\"key\": \"value\"}", "{\"key\": \"value\"}")]
    [InlineData("{\"key\": \"value\"}", "{\"key\": \"value\"}")]
    public void ExtractJson_VariousFormats_ReturnsJson(string content, string expected)
    {
        var json = ExtractJson(content);
        Assert.Contains("\"key\"", json);
    }

    [Fact]
    public async Task GenerateStructuredAsync_ValidResponse_ParsesCorrectly()
    {
        // Arrange with mocked HttpClient
        var mockHandler = new MockHttpMessageHandler();
        mockHandler.SetupResponse(new
        {
            id = "msg_123",
            type = "message",
            role = "assistant",
            content = new[] { new { type = "text", text = "{\"dicas\": []}" } },
            model = "claude-haiku-4-5-20251001",
            stop_reason = "end_turn",
            usage = new { input_tokens = 100, output_tokens = 50 }
        });

        var service = CreateService(mockHandler);

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>(
            "system", "user");

        // Assert
        Assert.NotNull(result);
        Assert.Empty(result.Dicas);
    }
}

public class DicasPromptTemplateTests
{
    [Fact]
    public void BuildUserPrompt_WithFullContext_IncludesAllFields()
    {
        var prompt = DicasPromptTemplate.BuildUserPrompt(
            etapa: 5,
            tipoFundo: "Multimercado",
            classificacaoCvm: "Multimercado Livre",
            publicoAlvo: "Investidor Qualificado",
            contextoFormulario: new Dictionary<string, object>
            {
                ["taxaAdministracao"] = "1.5",
                ["benchmark"] = "CDI"
            });

        Assert.Contains("Taxas", prompt);
        Assert.Contains("Multimercado", prompt);
        Assert.Contains("taxa administracao", prompt.ToLower());
    }

    [Fact]
    public void BuildUserPrompt_EmptyContext_DoesNotThrow()
    {
        var prompt = DicasPromptTemplate.BuildUserPrompt(
            etapa: 1,
            tipoFundo: null,
            classificacaoCvm: null,
            publicoAlvo: null,
            contextoFormulario: null);

        Assert.Contains("Identificação", prompt);
    }
}
```

### Integration Tests

```csharp
public class ClaudeLlmServiceIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    [Trait("Category", "Integration")]
    public async Task GenerateAsync_RealApi_ReturnsResponse()
    {
        // Skip if no API key
        var apiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY");
        if (string.IsNullOrEmpty(apiKey))
        {
            return; // Skip in CI without credentials
        }

        var service = CreateRealService(apiKey);

        var response = await service.GenerateAsync(
            DicasPromptTemplate.SystemPrompt,
            DicasPromptTemplate.BuildUserPrompt(5, "Multimercado", null, null, null));

        Assert.NotEmpty(response.Content);
        Assert.True(response.InputTokens > 0);
    }
}
```

### Manual Testing

1. Set environment variable: `export ANTHROPIC_API_KEY=your-key`
2. Start API: `nx serve core-ledger-api`
3. Test via integration test or temporary endpoint

## Dependencies

- None (can be developed in parallel with other Phase 3 slices)

## NuGet Packages

```xml
<PackageReference Include="Polly" Version="8.x" />
<PackageReference Include="Polly.Extensions.Http" Version="3.x" />
```

## Notes

### Why Claude over Azure OpenAI?

For this project, Claude was chosen because:
1. **Direct API access** - Simpler setup without Azure subscription
2. **Portuguese quality** - Excellent understanding of Brazilian Portuguese
3. **JSON mode** - Reliable structured output without function calling
4. **Cost** - Competitive pricing for the expected volume

### Future: Azure OpenAI Alternative

If needed, create `AzureOpenAILlmService` implementing the same interface:

```csharp
public class AzureOpenAILlmService : ILlmService
{
    // Use Azure.AI.OpenAI package
    // Same interface, different implementation
}
```

The service registration can be configured via feature flags:

```csharp
if (configuration["LlmProvider"] == "AzureOpenAI")
    services.AddScoped<ILlmService, AzureOpenAILlmService>();
else
    services.AddScoped<ILlmService, ClaudeLlmService>();
```
