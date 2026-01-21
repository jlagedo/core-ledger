# Slice 19: RAG Orchestration (Deferred - Phase 5)

## Objective

Combine vector search and LLM services into a complete RAG pipeline for generating contextual tips.

## Scope

- RAG service that orchestrates the full pipeline
- Context building from search results
- LLM prompt construction and execution
- Response parsing and validation
- Fallback to static tips on failure

## Technical Details

### RAG Service

```csharp
// CoreLedger.Application/Assistente/Services/RagAssistenteService.cs
namespace CoreLedger.Application.Assistente.Services;

public class RagAssistenteService : IAssistenteService
{
    private readonly IVectorSearchService _vectorSearch;
    private readonly ILlmService _llmService;
    private readonly IDistributedCache _cache;
    private readonly ILogger<RagAssistenteService> _logger;

    // Fallback service for when RAG fails
    private readonly StaticAssistenteService _fallbackService;

    private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(1);

    public RagAssistenteService(
        IVectorSearchService vectorSearch,
        ILlmService llmService,
        IDistributedCache cache,
        ILogger<RagAssistenteService> logger,
        ILogger<StaticAssistenteService> fallbackLogger)
    {
        _vectorSearch = vectorSearch;
        _llmService = llmService;
        _cache = cache;
        _logger = logger;
        _fallbackService = new StaticAssistenteService(fallbackLogger);
    }

    public async Task<DicasResponse> ObterDicasAsync(
        DicasRequest request,
        CancellationToken ct = default)
    {
        // 1. Check cache
        var cacheKey = GenerateCacheKey(request);
        var cached = await GetFromCacheAsync<DicasResponse>(cacheKey, ct);
        if (cached is not null)
        {
            _logger.LogDebug("Cache hit for request");
            return cached;
        }

        try
        {
            // 2. Build search query
            var searchQuery = SearchQueryBuilder.BuildContextualQuery(
                request.Etapa,
                request.TipoFundo,
                request.CampoAtivo,
                request.ContextoFormulario);

            // 3. Search for relevant documents
            var filters = new VectorSearchFilters
            {
                TiposFundo = request.TipoFundo is not null ? new[] { request.TipoFundo } : null,
                EtapasWizard = new[] { request.Etapa },
                ApenasAtivos = true
            };

            var searchResults = await _vectorSearch.SearchAsync(searchQuery, topK: 5, filters, ct);

            if (searchResults.Count == 0)
            {
                _logger.LogWarning("No relevant documents found for query");
                return await _fallbackService.ObterDicasAsync(request, ct);
            }

            // 4. Generate tips using LLM
            var userPrompt = DicasPromptTemplate.BuildUserPrompt(
                request.Etapa,
                request.TipoFundo,
                request.ClassificacaoCvm,
                request.PublicoAlvo,
                request.CampoAtivo,
                request.ContextoFormulario,
                searchResults);

            var llmResponse = await _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                DicasPromptTemplate.SystemPrompt,
                userPrompt,
                new LlmOptions { Temperature = 0.5, MaxTokens = 1500 },
                ct);

            if (llmResponse?.Dicas is null || llmResponse.Dicas.Count == 0)
            {
                _logger.LogWarning("LLM returned no tips");
                return await _fallbackService.ObterDicasAsync(request, ct);
            }

            // 5. Convert and enrich response
            var dicas = llmResponse.Dicas.Select((d, i) => new DicaDto
            {
                Id = $"rag-{request.Etapa}-{i}",
                Tipo = d.Tipo,
                Titulo = d.Titulo,
                Conteudo = d.Conteudo,
                Fonte = ParseFonte(d.Fonte),
                Relevancia = 1.0 - (i * 0.1), // Higher relevance for earlier items
                CamposRelacionados = request.CampoAtivo is not null
                    ? new[] { request.CampoAtivo }
                    : Array.Empty<string>()
            }).ToList();

            var response = new DicasResponse
            {
                Dicas = dicas,
                CacheKey = cacheKey,
                TemMaisDicas = searchResults.Count > 5
            };

            // 6. Cache result
            await SetCacheAsync(cacheKey, response, CacheDuration, ct);

            return response;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "RAG pipeline failed, falling back to static tips");
            return await _fallbackService.ObterDicasAsync(request, ct);
        }
    }

    public async Task<DicasResponse> ObterDicasPorEtapaAsync(
        int etapaId,
        string? tipoFundo = null,
        string? publicoAlvo = null,
        CancellationToken ct = default)
    {
        // For simple pre-fetch, use static service
        // RAG is better for contextual requests
        return await _fallbackService.ObterDicasPorEtapaAsync(etapaId, tipoFundo, publicoAlvo, ct);
    }

    public async Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
    {
        // Store feedback for model improvement
        // For now, just log it
        _logger.LogInformation(
            "RAG feedback: DicaId={DicaId}, Util={Util}",
            request.DicaId,
            request.Util);
    }

    private static FonteDicaDto? ParseFonte(string? fonte)
    {
        if (string.IsNullOrEmpty(fonte)) return null;

        var parts = fonte.Split(',', 2);
        return new FonteDicaDto
        {
            Documento = parts[0].Trim(),
            Secao = parts.Length > 1 ? parts[1].Trim() : null,
            DataAtualizacao = null
        };
    }

    private string GenerateCacheKey(DicasRequest request)
    {
        var hash = JsonSerializer.Serialize(new
        {
            request.Etapa,
            request.TipoFundo,
            request.CampoAtivo,
            request.ClassificacaoCvm,
            request.PublicoAlvo
        }).GetHashCode();
        return $"rag-dicas:{hash}";
    }

    private async Task<T?> GetFromCacheAsync<T>(string key, CancellationToken ct) where T : class
    {
        var json = await _cache.GetStringAsync(key, ct);
        return json is not null ? JsonSerializer.Deserialize<T>(json) : null;
    }

    private async Task SetCacheAsync<T>(string key, T value, TimeSpan duration, CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(value);
        await _cache.SetStringAsync(key, json, new DistributedCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = duration
        }, ct);
    }
}
```

### Service Registration

```csharp
// DI Configuration
services.AddScoped<StaticAssistenteService>();

// Use RAG service when LLM is configured
if (configuration.GetSection("OpenAI:ApiKey").Exists())
{
    services.AddScoped<IAssistenteService, RagAssistenteService>();
}
else
{
    services.AddScoped<IAssistenteService, StaticAssistenteService>();
}
```

### Feature Flag Support

```csharp
// For gradual rollout
public class AssistenteServiceFactory : IAssistenteService
{
    private readonly RagAssistenteService _ragService;
    private readonly StaticAssistenteService _staticService;
    private readonly IFeatureManager _featureManager;

    public async Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct)
    {
        if (await _featureManager.IsEnabledAsync("RagAssistente"))
        {
            return await _ragService.ObterDicasAsync(request, ct);
        }
        return await _staticService.ObterDicasAsync(request, ct);
    }
}
```

## Acceptance Criteria

- [ ] RagAssistenteService combines vector search + LLM
- [ ] Falls back to static tips on failure
- [ ] Caches RAG results for 1 hour
- [ ] Logs token usage and errors
- [ ] Can be enabled/disabled via configuration
- [ ] Feature flag support for gradual rollout

## Test Plan

### Unit Tests

```csharp
public class RagAssistenteServiceTests
{
    [Fact]
    public async Task ObterDicasAsync_UsesVectorSearchAndLlm()
    {
        // Setup mocks
        // Verify search called
        // Verify LLM called with search results
        // Verify response
    }

    [Fact]
    public async Task ObterDicasAsync_FallsBackOnError()
    {
        // Mock LLM to throw
        // Verify fallback to static tips
    }

    [Fact]
    public async Task ObterDicasAsync_UsesCacheOnHit()
    {
        // Pre-populate cache
        // Call service
        // Verify no LLM/search calls
    }
}
```

### Integration Tests

```csharp
public class RagIntegrationTests
{
    [Fact]
    public async Task EndToEnd_ReturnsContextualTips()
    {
        // Upload test document
        // Process document (embeddings)
        // Request tips
        // Verify tips are contextual
    }
}
```

## Dependencies

- Slice 11: Pure Model Service (for fallback pattern)
- Slice 18: Vector Search Service

## Estimated Effort

Medium - Service orchestration and error handling
