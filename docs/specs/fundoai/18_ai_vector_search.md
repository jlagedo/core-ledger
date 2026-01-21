# Slice 18: Vector Search Service (Deferred - Phase 5)

## Objective

Create a high-level service for semantic search that combines embedding generation and vector lookup.

## Scope

- Vector search service abstraction
- Query preprocessing
- Result ranking and deduplication
- Caching of search results

## Technical Details

### Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IVectorSearchService.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IVectorSearchService
{
    Task<IReadOnlyList<SearchResult>> SearchAsync(
        string query,
        int topK = 5,
        VectorSearchFilters? filters = null,
        CancellationToken ct = default);
}

public record SearchResult
{
    public required string Content { get; init; }
    public required string DocumentoNome { get; init; }
    public required string TipoDocumento { get; init; }
    public string? Secao { get; init; }
    public required double Score { get; init; }
    public required IReadOnlyList<string> CamposRelacionados { get; init; }
}
```

### Implementation

```csharp
// CoreLedger.Infrastructure/Services/VectorSearchService.cs
namespace CoreLedger.Infrastructure.Services;

public class VectorSearchService : IVectorSearchService
{
    private readonly IEmbeddingService _embeddingService;
    private readonly IVectorRepository _vectorRepository;
    private readonly IDistributedCache _cache;
    private readonly ILogger<VectorSearchService> _logger;

    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(30);

    public VectorSearchService(
        IEmbeddingService embeddingService,
        IVectorRepository vectorRepository,
        IDistributedCache cache,
        ILogger<VectorSearchService> logger)
    {
        _embeddingService = embeddingService;
        _vectorRepository = vectorRepository;
        _cache = cache;
        _logger = logger;
    }

    public async Task<IReadOnlyList<SearchResult>> SearchAsync(
        string query,
        int topK = 5,
        VectorSearchFilters? filters = null,
        CancellationToken ct = default)
    {
        // Check cache
        var cacheKey = GenerateCacheKey(query, topK, filters);
        var cached = await _cache.GetStringAsync(cacheKey, ct);
        if (cached is not null)
        {
            _logger.LogDebug("Cache hit for query: {Query}", query);
            return JsonSerializer.Deserialize<List<SearchResult>>(cached) ?? new List<SearchResult>();
        }

        _logger.LogInformation("Searching for: {Query}", query);

        // 1. Preprocess query
        var preprocessedQuery = PreprocessQuery(query);

        // 2. Generate embedding
        var queryEmbedding = await _embeddingService.GenerateEmbeddingAsync(preprocessedQuery, ct);

        // 3. Search vectors
        var chunks = await _vectorRepository.SearchSimilarAsync(queryEmbedding, topK * 2, filters, ct);

        // 4. Deduplicate and rank
        var results = chunks
            .GroupBy(c => c.Chunk.DocumentoId)
            .SelectMany(g => g.Take(2)) // Max 2 chunks per document
            .OrderByDescending(c => c.Score)
            .Take(topK)
            .Select(c => new SearchResult
            {
                Content = c.Chunk.Conteudo,
                DocumentoNome = c.Chunk.Documento.Nome,
                TipoDocumento = c.Chunk.Documento.TipoDocumento,
                Score = c.Score,
                CamposRelacionados = c.Chunk.CamposRelacionados
            })
            .ToList();

        // Cache results
        await _cache.SetStringAsync(
            cacheKey,
            JsonSerializer.Serialize(results),
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = CacheDuration },
            ct);

        return results;
    }

    private static string PreprocessQuery(string query)
    {
        // Remove extra whitespace, normalize
        return Regex.Replace(query.Trim(), @"\s+", " ");
    }

    private static string GenerateCacheKey(string query, int topK, VectorSearchFilters? filters)
    {
        var filterHash = filters is not null
            ? JsonSerializer.Serialize(filters).GetHashCode().ToString()
            : "nofilter";
        return $"vsearch:{query.GetHashCode()}:{topK}:{filterHash}";
    }
}
```

### Query Builder Helper

```csharp
// Helper to build contextual search queries
public static class SearchQueryBuilder
{
    public static string BuildContextualQuery(
        int etapa,
        string? tipoFundo,
        string? campoAtivo,
        Dictionary<string, object>? contexto)
    {
        var parts = new List<string>();

        // Add step context
        var etapaLabel = GetEtapaLabel(etapa);
        parts.Add($"Configuração de {etapaLabel} para fundo de investimento");

        // Add fund type
        if (!string.IsNullOrEmpty(tipoFundo))
        {
            parts.Add($"tipo {tipoFundo}");
        }

        // Add active field
        if (!string.IsNullOrEmpty(campoAtivo))
        {
            parts.Add($"campo {campoAtivo}");
        }

        // Add relevant context values
        if (contexto?.Any() == true)
        {
            var contextParts = contexto
                .Where(kv => kv.Value is not null)
                .Select(kv => $"{kv.Key}: {kv.Value}")
                .Take(3);
            parts.AddRange(contextParts);
        }

        return string.Join(". ", parts);
    }

    private static string GetEtapaLabel(int etapa) => etapa switch
    {
        1 => "identificação",
        2 => "classificação",
        3 => "características",
        4 => "parâmetros da cota",
        5 => "taxas",
        6 => "prazos",
        7 => "classes",
        8 => "revisão",
        _ => "fundo"
    };
}
```

## Acceptance Criteria

- [ ] IVectorSearchService interface defined
- [ ] Combines embedding + vector search
- [ ] Query preprocessing
- [ ] Result deduplication (max per document)
- [ ] Result caching (30min TTL)
- [ ] Returns structured SearchResult with metadata

## Test Plan

### Unit Tests

```csharp
public class VectorSearchServiceTests
{
    [Fact]
    public async Task SearchAsync_CachesResults()
    {
        // First call generates embeddings
        // Second call uses cache
    }

    [Fact]
    public async Task SearchAsync_DeduplicatesResults()
    {
        // Multiple chunks from same document
        // Should return max 2 per document
    }
}
```

## Dependencies

- Slice 16: Embedding Service
- Slice 17: Vector Storage

## Estimated Effort

Small-Medium - Service orchestration
