# Slice 20: Caching Layer (Deferred - Phase 6)

## Objective

Implement comprehensive caching using Redis for improved performance and reduced LLM costs.

## Scope

- Redis-based distributed cache
- Cache key strategies
- TTL management
- Cache invalidation on document updates
- Metrics for cache hit rates

## Technical Details

### Cache Configuration

```csharp
// Program.cs / DI Configuration
services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = configuration.GetConnectionString("Redis");
    options.InstanceName = "CoreLedger:Assistente:";
});

// Custom cache service for assistente
services.AddSingleton<IAssistenteCacheService, RedisCacheService>();
```

### Cache Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IAssistenteCacheService.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IAssistenteCacheService
{
    Task<T?> GetAsync<T>(string key, CancellationToken ct = default) where T : class;
    Task SetAsync<T>(string key, T value, TimeSpan? expiry = null, CancellationToken ct = default) where T : class;
    Task RemoveAsync(string key, CancellationToken ct = default);
    Task RemoveByPatternAsync(string pattern, CancellationToken ct = default);
    Task<CacheStats> GetStatsAsync(CancellationToken ct = default);
}

public record CacheStats(long Hits, long Misses, double HitRate, int KeyCount);
```

### Redis Implementation

```csharp
// CoreLedger.Infrastructure/Services/RedisCacheService.cs
namespace CoreLedger.Infrastructure.Services;

using StackExchange.Redis;
using System.Text.Json;

public class RedisCacheService : IAssistenteCacheService
{
    private readonly IConnectionMultiplexer _redis;
    private readonly IDatabase _db;
    private readonly ILogger<RedisCacheService> _logger;
    private readonly string _prefix = "CoreLedger:Assistente:";

    // Metrics
    private long _hits;
    private long _misses;

    public RedisCacheService(
        IConnectionMultiplexer redis,
        ILogger<RedisCacheService> logger)
    {
        _redis = redis;
        _db = redis.GetDatabase();
        _logger = logger;
    }

    public async Task<T?> GetAsync<T>(string key, CancellationToken ct = default) where T : class
    {
        var fullKey = _prefix + key;
        var value = await _db.StringGetAsync(fullKey);

        if (value.IsNullOrEmpty)
        {
            Interlocked.Increment(ref _misses);
            return null;
        }

        Interlocked.Increment(ref _hits);
        return JsonSerializer.Deserialize<T>(value!);
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan? expiry = null, CancellationToken ct = default) where T : class
    {
        var fullKey = _prefix + key;
        var json = JsonSerializer.Serialize(value);
        expiry ??= TimeSpan.FromHours(1);

        await _db.StringSetAsync(fullKey, json, expiry);
        _logger.LogDebug("Cached: {Key} (TTL: {TTL})", key, expiry);
    }

    public async Task RemoveAsync(string key, CancellationToken ct = default)
    {
        var fullKey = _prefix + key;
        await _db.KeyDeleteAsync(fullKey);
        _logger.LogDebug("Cache removed: {Key}", key);
    }

    public async Task RemoveByPatternAsync(string pattern, CancellationToken ct = default)
    {
        var server = _redis.GetServer(_redis.GetEndPoints().First());
        var keys = server.Keys(pattern: _prefix + pattern + "*").ToArray();

        if (keys.Length > 0)
        {
            await _db.KeyDeleteAsync(keys);
            _logger.LogInformation("Cache cleared: {Count} keys matching {Pattern}", keys.Length, pattern);
        }
    }

    public Task<CacheStats> GetStatsAsync(CancellationToken ct = default)
    {
        var total = _hits + _misses;
        var hitRate = total > 0 ? (double)_hits / total : 0;

        return Task.FromResult(new CacheStats(_hits, _misses, hitRate, 0));
    }
}
```

### Cache Key Strategies

```csharp
// CoreLedger.Application/Assistente/CacheKeys.cs
namespace CoreLedger.Application.Assistente;

public static class CacheKeys
{
    /// <summary>
    /// Cache key for step-based tips (no context)
    /// TTL: 24 hours
    /// </summary>
    public static string StepTips(int etapa, string? tipoFundo = null)
        => $"tips:step:{etapa}:{tipoFundo ?? "all"}";

    /// <summary>
    /// Cache key for contextual tips
    /// TTL: 1 hour
    /// </summary>
    public static string ContextualTips(DicasRequest request)
    {
        var hash = ComputeHash(request);
        return $"tips:contextual:{hash}";
    }

    /// <summary>
    /// Cache key for vector search results
    /// TTL: 30 minutes
    /// </summary>
    public static string VectorSearch(string queryHash, string filterHash)
        => $"vsearch:{queryHash}:{filterHash}";

    /// <summary>
    /// Cache key for document embeddings
    /// TTL: 7 days
    /// </summary>
    public static string DocumentEmbedding(Guid documentId)
        => $"embedding:doc:{documentId}";

    /// <summary>
    /// Pattern for invalidating all tips cache
    /// </summary>
    public static string AllTipsPattern => "tips:*";

    private static string ComputeHash(DicasRequest request)
    {
        var json = JsonSerializer.Serialize(new
        {
            request.Etapa,
            request.TipoFundo,
            request.ClassificacaoCvm,
            request.CampoAtivo
        });
        return Convert.ToBase64String(MD5.HashData(Encoding.UTF8.GetBytes(json)));
    }
}
```

### Cache Invalidation on Document Update

```csharp
// Event handler for document updates
public class DocumentoAtualizadoHandler : INotificationHandler<DocumentoAtualizadoEvent>
{
    private readonly IAssistenteCacheService _cache;
    private readonly ILogger<DocumentoAtualizadoHandler> _logger;

    public async Task Handle(DocumentoAtualizadoEvent notification, CancellationToken ct)
    {
        // Invalidate all tips cache when documents change
        await _cache.RemoveByPatternAsync(CacheKeys.AllTipsPattern, ct);

        // Invalidate embedding cache for this document
        await _cache.RemoveAsync(CacheKeys.DocumentEmbedding(notification.DocumentoId), ct);

        _logger.LogInformation(
            "Cache invalidated for documento {DocumentoId}",
            notification.DocumentoId);
    }
}
```

### Cache Warming

```csharp
// CoreLedger.Application/Assistente/Services/CacheWarmingService.cs
public class CacheWarmingService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<CacheWarmingService> _logger;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Wait for app startup
        await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await WarmCacheAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Cache warming failed");
            }

            // Re-warm every 4 hours
            await Task.Delay(TimeSpan.FromHours(4), stoppingToken);
        }
    }

    private async Task WarmCacheAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var assistenteService = scope.ServiceProvider.GetRequiredService<IAssistenteService>();

        _logger.LogInformation("Starting cache warming");

        // Pre-fetch tips for each step
        var tiposFundo = new[] { "MULTIMERCADO", "RENDA_FIXA", "ACOES", "FIDC" };

        foreach (var etapa in Enumerable.Range(1, 8))
        {
            foreach (var tipo in tiposFundo)
            {
                await assistenteService.ObterDicasPorEtapaAsync(etapa, tipo, ct: ct);
            }
        }

        _logger.LogInformation("Cache warming completed");
    }
}
```

### Metrics Endpoint

```csharp
// Add to AssistenteController
[HttpGet("cache/stats")]
[Authorize(Roles = "Admin")]
public async Task<ActionResult<CacheStats>> GetCacheStats(CancellationToken ct)
{
    var stats = await _cacheService.GetStatsAsync(ct);
    return Ok(stats);
}
```

## Acceptance Criteria

- [ ] Redis distributed cache configured
- [ ] Cache keys follow consistent strategy
- [ ] TTL appropriate for each cache type
- [ ] Cache invalidation on document updates
- [ ] Cache warming on startup
- [ ] Metrics endpoint for monitoring
- [ ] Pattern-based cache clearing

## Test Plan

### Unit Tests

```csharp
public class RedisCacheServiceTests
{
    [Fact]
    public async Task GetAsync_CacheHit_IncrementsHitCounter()
    {
        // Set value, get value
        // Verify hit count increased
    }

    [Fact]
    public async Task RemoveByPatternAsync_RemovesMatchingKeys()
    {
        // Add multiple keys
        // Remove by pattern
        // Verify only matching keys removed
    }
}
```

### Manual Testing

1. Make tip request - verify miss
2. Repeat request - verify hit (faster response)
3. Update document - verify cache cleared
4. Check /cache/stats endpoint

## Dependencies

- Slice 11: Pure Model Service (or Slice 19: RAG Orchestration)

## Notes

- Requires Redis server
- Connection string in appsettings: `ConnectionStrings:Redis`

## Estimated Effort

Medium - Redis integration and cache strategies
