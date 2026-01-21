# Slice 11: Pure Model Assistente Service

## Objective

Create `PureModelAssistenteService` that uses Claude's trained knowledge directly to generate fund administration tips, without RAG or document retrieval.

## Scope

- Implement IAssistenteService using only ILlmService
- Build prompts from wizard context
- Parse LLM responses into DTOs
- Fallback to StaticAssistenteService on failure
- Feature flag for enabling/disabling

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    PureModelAssistenteService                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  DicasRequest ─────┬─────▶ Build Prompt ─────▶ ILlmService (Claude) │
│                    │              │                    │            │
│                    │              │                    ▼            │
│                    │              │           Parse JSON Response   │
│                    │              │                    │            │
│                    │              │                    ▼            │
│                    │              │           Map to DicasResponse  │
│                    │              │                    │            │
│                    │              ▼                    │            │
│                    │         On Failure ───────────────┘            │
│                    │              │                                 │
│                    │              ▼                                 │
│                    └────▶ StaticAssistenteService (fallback)        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Technical Details

### Service Implementation

```csharp
// CoreLedger.Application/Assistente/Services/PureModelAssistenteService.cs
namespace CoreLedger.Application.Assistente.Services;

using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Assistente.Prompts;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

public class PureModelAssistenteService : IAssistenteService
{
    private readonly ILlmService _llmService;
    private readonly StaticAssistenteService _fallbackService;
    private readonly ILogger<PureModelAssistenteService> _logger;
    private readonly PureModelOptions _options;

    public PureModelAssistenteService(
        ILlmService llmService,
        StaticAssistenteService fallbackService,
        IOptions<PureModelOptions> options,
        ILogger<PureModelAssistenteService> logger)
    {
        _llmService = llmService;
        _fallbackService = fallbackService;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<DicasResponse> ObterDicasAsync(
        DicasRequest request,
        CancellationToken ct = default)
    {
        try
        {
            _logger.LogInformation(
                "Generating tips with Claude for step {Etapa}, tipoFundo={TipoFundo}",
                request.Etapa,
                request.TipoFundo);

            var userPrompt = DicasPromptTemplate.BuildUserPrompt(
                request.Etapa,
                request.TipoFundo,
                request.ClassificacaoCvm,
                request.PublicoAlvo,
                request.ContextoFormulario);

            var llmResponse = await _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                DicasPromptTemplate.SystemPrompt,
                userPrompt,
                new LlmOptions
                {
                    Temperature = _options.Temperature,
                    MaxTokens = _options.MaxTokens
                },
                ct);

            if (llmResponse?.Dicas is null || llmResponse.Dicas.Count == 0)
            {
                _logger.LogWarning("Claude returned empty tips, falling back to static");
                return await _fallbackService.ObterDicasPorEtapaAsync(request.Etapa, request.TipoFundo, request.PublicoAlvo, ct);
            }

            var dicas = MapLlmDicasToDto(llmResponse.Dicas, request.Etapa);

            _logger.LogInformation(
                "Generated {Count} tips for step {Etapa}",
                dicas.Count,
                request.Etapa);

            return new DicasResponse
            {
                Dicas = dicas,
                TemMaisDicas = false,
                Fonte = "claude"
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to generate tips with Claude, falling back to static");
            return await _fallbackService.ObterDicasPorEtapaAsync(request.Etapa, request.TipoFundo, request.PublicoAlvo, ct);
        }
    }

    public async Task<DicasResponse> ObterDicasPorEtapaAsync(
        int etapaId,
        string? tipoFundo = null,
        string? publicoAlvo = null,
        CancellationToken ct = default)
    {
        var request = new DicasRequest
        {
            Etapa = etapaId,
            TipoFundo = tipoFundo,
            PublicoAlvo = publicoAlvo
        };

        return await ObterDicasAsync(request, ct);
    }

    public Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
    {
        // Delegate to fallback service which logs feedback
        return _fallbackService.RegistrarFeedbackAsync(request, ct);
    }

    private IReadOnlyList<DicaDto> MapLlmDicasToDto(IReadOnlyList<LlmDica> llmDicas, int etapa)
    {
        return llmDicas.Select((dica, index) => new DicaDto
        {
            Id = $"llm-{etapa}-{index:D3}",
            Tipo = NormalizeTipo(dica.Tipo),
            Titulo = dica.Titulo,
            Conteudo = dica.Conteudo,
            Fonte = !string.IsNullOrEmpty(dica.Fonte)
                ? new FonteDicaDto { Documento = dica.Fonte }
                : null,
            Relevancia = 0.9 - (index * 0.05) // First tip has highest relevance
        }).ToList();
    }

    private static string NormalizeTipo(string tipo)
    {
        return tipo.ToLowerInvariant() switch
        {
            "referencia" or "referência" => "referencia",
            "sugestao" or "sugestão" => "sugestao",
            "alerta" => "alerta",
            "informacao" or "informação" => "informacao",
            _ => "informacao"
        };
    }
}
```

### Configuration Options

```csharp
// CoreLedger.Application/Assistente/Options/PureModelOptions.cs
namespace CoreLedger.Application.Assistente.Options;

public class PureModelOptions
{
    public const string Section = "Assistente:PureModel";

    public bool Enabled { get; init; } = true;
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public int MaxDicas { get; init; } = 3;
}
```

```json
// appsettings.json
{
  "Assistente": {
    "PureModel": {
      "Enabled": true,
      "Temperature": 0.7,
      "MaxTokens": 1024,
      "MaxDicas": 3
    }
  }
}
```

### Updated DicasResponse

```csharp
// CoreLedger.Application/Assistente/DTOs/DicasResponse.cs (updated)
namespace CoreLedger.Application.Assistente.DTOs;

public record DicasResponse
{
    public required IReadOnlyList<DicaDto> Dicas { get; init; }
    public string? CacheKey { get; init; }
    public bool TemMaisDicas { get; init; }

    /// <summary>
    /// Source of tips: "static", "claude", or "rag" (future)
    /// </summary>
    public string Fonte { get; init; } = "static";
}
```

### Dependency Injection

```csharp
// In DI configuration
public static IServiceCollection AddAssistenteServices(
    this IServiceCollection services,
    IConfiguration configuration)
{
    // Always register static service (used as fallback)
    services.AddScoped<StaticAssistenteService>();

    // Configure options
    services.Configure<PureModelOptions>(
        configuration.GetSection(PureModelOptions.Section));

    // Register the appropriate implementation
    var pureModelEnabled = configuration.GetValue<bool>("Assistente:PureModel:Enabled", true);

    if (pureModelEnabled)
    {
        services.AddScoped<IAssistenteService, PureModelAssistenteService>();
    }
    else
    {
        services.AddScoped<IAssistenteService, StaticAssistenteService>();
    }

    return services;
}
```

### Controller (No Changes Needed)

The existing `AssistenteController` from Slice 08 works without modification because it depends on `IAssistenteService`:

```csharp
// The controller doesn't know or care if it's using
// StaticAssistenteService, PureModelAssistenteService, or RagAssistenteService
public class AssistenteController : ControllerBase
{
    private readonly IAssistenteService _assistenteService; // Injected by DI

    [HttpPost("dicas")]
    public async Task<ActionResult<DicasResponse>> ObterDicas(
        [FromBody] DicasRequest request,
        CancellationToken ct)
    {
        var response = await _assistenteService.ObterDicasAsync(request, ct);
        return Ok(response);
    }
}
```

## Acceptance Criteria

- [ ] PureModelAssistenteService implements IAssistenteService
- [ ] Uses ILlmService to generate tips
- [ ] Builds prompts using DicasPromptTemplate
- [ ] Parses LLM JSON response correctly
- [ ] Falls back to StaticAssistenteService on any failure
- [ ] Logs all LLM calls with token usage
- [ ] Normalizes tip types (handles accents)
- [ ] Generates unique IDs for LLM tips
- [ ] Feature flag to disable and use static only
- [ ] Response includes "fonte" field indicating source

## Test Plan

### Unit Tests

```csharp
public class PureModelAssistenteServiceTests
{
    private readonly Mock<ILlmService> _mockLlmService;
    private readonly StaticAssistenteService _fallbackService;
    private readonly PureModelAssistenteService _service;

    public PureModelAssistenteServiceTests()
    {
        _mockLlmService = new Mock<ILlmService>();
        _fallbackService = new StaticAssistenteService(new NullLogger<StaticAssistenteService>());

        var options = Options.Create(new PureModelOptions { Enabled = true });
        _service = new PureModelAssistenteService(
            _mockLlmService.Object,
            _fallbackService,
            options,
            new NullLogger<PureModelAssistenteService>());
    }

    [Fact]
    public async Task ObterDicasAsync_LlmReturnsValidResponse_ReturnsMappedDicas()
    {
        // Arrange
        _mockLlmService
            .Setup(s => s.GenerateStructuredAsync<LlmDicasResponse>(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<LlmOptions>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LlmDicasResponse
            {
                Dicas = new List<LlmDica>
                {
                    new() { Tipo = "sugestão", Titulo = "Test", Conteudo = "Content" }
                }
            });

        var request = new DicasRequest { Etapa = 5 };

        // Act
        var response = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Single(response.Dicas);
        Assert.Equal("sugestao", response.Dicas[0].Tipo); // Normalized
        Assert.Equal("claude", response.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_LlmThrows_FallsBackToStatic()
    {
        // Arrange
        _mockLlmService
            .Setup(s => s.GenerateStructuredAsync<LlmDicasResponse>(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<LlmOptions>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException("API error"));

        var request = new DicasRequest { Etapa = 5 };

        // Act
        var response = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotEmpty(response.Dicas); // From static fallback
        Assert.Equal("static", response.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_LlmReturnsNull_FallsBackToStatic()
    {
        // Arrange
        _mockLlmService
            .Setup(s => s.GenerateStructuredAsync<LlmDicasResponse>(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<LlmOptions>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((LlmDicasResponse?)null);

        var request = new DicasRequest { Etapa = 5 };

        // Act
        var response = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotEmpty(response.Dicas);
        Assert.Equal("static", response.Fonte);
    }

    [Theory]
    [InlineData("referência", "referencia")]
    [InlineData("sugestão", "sugestao")]
    [InlineData("informação", "informacao")]
    [InlineData("ALERTA", "alerta")]
    [InlineData("unknown", "informacao")]
    public void NormalizeTipo_VariousInputs_ReturnsNormalized(string input, string expected)
    {
        // Use reflection or make method internal for testing
        var result = NormalizeTipo(input);
        Assert.Equal(expected, result);
    }
}
```

### Integration Tests

```csharp
public class PureModelIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task ObterDicas_WithPureModel_ReturnsClaudeTips()
    {
        // This test requires ANTHROPIC_API_KEY
        var apiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY");
        if (string.IsNullOrEmpty(apiKey))
        {
            return; // Skip without API key
        }

        var client = CreateAuthenticatedClient();

        var request = new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "Multimercado",
            ClassificacaoCvm = "Multimercado Livre"
        };

        var response = await client.PostAsJsonAsync("/api/v1/assistente/dicas", request);
        response.EnsureSuccessStatusCode();

        var result = await response.Content.ReadFromJsonAsync<DicasResponse>();

        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("claude", result.Fonte);
    }
}
```

### Manual Testing

1. Configure API key: `export ANTHROPIC_API_KEY=your-key`
2. Start API: `nx serve core-ledger-api`
3. Test endpoint:

```bash
curl -X POST "http://localhost:5071/api/v1/assistente/dicas" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{
    "etapa": 5,
    "tipoFundo": "Multimercado",
    "classificacaoCvm": "Multimercado Livre",
    "publicoAlvo": "Investidor Qualificado"
  }'
```

Expected response:
```json
{
  "dicas": [
    {
      "id": "llm-5-000",
      "tipo": "referencia",
      "titulo": "Taxa de Administração",
      "conteudo": "Para fundos **Multimercado Livre** destinados a Investidores Qualificados...",
      "fonte": { "documento": "Resolução CVM 175, Art. 47" },
      "relevancia": 0.9
    }
  ],
  "temMaisDicas": false,
  "fonte": "claude"
}
```

## Dependencies

- Slice 08: Backend Controller (provides IAssistenteService interface)
- Slice 10: LLM Service (provides ILlmService)

## Notes

### Fallback Strategy

The service uses a "fail-safe" pattern:
1. Try Claude API
2. If anything fails (timeout, parsing error, empty response), use static tips
3. Never return an error to the frontend

This ensures the UI always has something to display.

### Future: RAG Integration

When RAG is implemented (Slice 19), create `RagAssistenteService` that:
1. Searches vector database for relevant documents
2. Includes document context in Claude prompt
3. Returns tips with document citations

The DI registration can switch implementations:

```csharp
if (configuration["Assistente:UseRAG"] == "true")
    services.AddScoped<IAssistenteService, RagAssistenteService>();
else if (configuration["Assistente:PureModel:Enabled"] == "true")
    services.AddScoped<IAssistenteService, PureModelAssistenteService>();
else
    services.AddScoped<IAssistenteService, StaticAssistenteService>();
```
