# Slice 17: Vector Storage (Deferred - Phase 5)

## Objective

Set up pgvector for similarity search and create the repository for vector operations.

## Scope

- pgvector extension configuration
- Vector repository with similarity search
- Index optimization for performance
- Query helpers for filtered search

## Technical Details

### PostgreSQL pgvector Setup

```sql
-- Enable extension (requires superuser)
CREATE EXTENSION IF NOT EXISTS vector;

-- Verify installation
SELECT * FROM pg_extension WHERE extname = 'vector';
```

### Vector Repository Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IVectorRepository.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IVectorRepository
{
    Task<IReadOnlyList<ChunkWithScore>> SearchSimilarAsync(
        float[] queryEmbedding,
        int topK = 5,
        VectorSearchFilters? filters = null,
        CancellationToken ct = default);

    Task AddChunksAsync(IEnumerable<ChunkDocumento> chunks, CancellationToken ct = default);
    Task DeleteChunksByDocumentoAsync(Guid documentoId, CancellationToken ct = default);
}

public record ChunkWithScore(ChunkDocumento Chunk, double Score);

public record VectorSearchFilters
{
    public IReadOnlyList<string>? TiposFundo { get; init; }
    public IReadOnlyList<int>? EtapasWizard { get; init; }
    public IReadOnlyList<string>? CamposRelacionados { get; init; }
    public bool ApenasAtivos { get; init; } = true;
}
```

### Repository Implementation

```csharp
// CoreLedger.Infrastructure/Repositories/VectorRepository.cs
namespace CoreLedger.Infrastructure.Repositories;

using Microsoft.EntityFrameworkCore;
using Npgsql;
using Pgvector;
using Pgvector.EntityFrameworkCore;

public class VectorRepository : IVectorRepository
{
    private readonly CoreLedgerDbContext _context;
    private readonly ILogger<VectorRepository> _logger;

    public VectorRepository(CoreLedgerDbContext context, ILogger<VectorRepository> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<IReadOnlyList<ChunkWithScore>> SearchSimilarAsync(
        float[] queryEmbedding,
        int topK = 5,
        VectorSearchFilters? filters = null,
        CancellationToken ct = default)
    {
        var queryVector = new Vector(queryEmbedding);

        var query = _context.ChunksDocumento
            .Include(c => c.Documento)
            .Where(c => c.Embedding != null);

        // Apply filters
        if (filters?.ApenasAtivos == true)
        {
            query = query.Where(c => c.Documento.Ativo);
        }

        if (filters?.TiposFundo?.Any() == true)
        {
            query = query.Where(c => c.TiposFundo.Any(t => filters.TiposFundo.Contains(t)));
        }

        if (filters?.EtapasWizard?.Any() == true)
        {
            query = query.Where(c => c.EtapasWizard.Any(e => filters.EtapasWizard.Contains(e)));
        }

        if (filters?.CamposRelacionados?.Any() == true)
        {
            query = query.Where(c => c.CamposRelacionados.Any(campo => filters.CamposRelacionados.Contains(campo)));
        }

        // Perform similarity search using cosine distance
        var results = await query
            .OrderBy(c => c.Embedding!.CosineDistance(queryVector))
            .Take(topK)
            .Select(c => new
            {
                Chunk = c,
                Distance = c.Embedding!.CosineDistance(queryVector)
            })
            .ToListAsync(ct);

        return results
            .Select(r => new ChunkWithScore(r.Chunk, 1 - r.Distance)) // Convert distance to similarity score
            .ToList();
    }

    public async Task AddChunksAsync(IEnumerable<ChunkDocumento> chunks, CancellationToken ct = default)
    {
        await _context.ChunksDocumento.AddRangeAsync(chunks, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task DeleteChunksByDocumentoAsync(Guid documentoId, CancellationToken ct = default)
    {
        await _context.ChunksDocumento
            .Where(c => c.DocumentoId == documentoId)
            .ExecuteDeleteAsync(ct);
    }
}
```

### EF Core Configuration for pgvector

```csharp
// In DbContext OnConfiguring
protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
{
    optionsBuilder.UseNpgsql(connectionString, options =>
    {
        options.UseVector(); // Enable pgvector
    });
}
```

### Index Management

```sql
-- Create IVFFlat index for approximate nearest neighbor search
-- Run after loading initial data for better performance
DROP INDEX IF EXISTS idx_chunks_embedding;

CREATE INDEX idx_chunks_embedding ON assistente.chunks_documento
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- For exact search (smaller datasets)
CREATE INDEX idx_chunks_embedding_exact ON assistente.chunks_documento
    USING hnsw (embedding vector_cosine_ops);
```

## Acceptance Criteria

- [ ] pgvector extension enabled in PostgreSQL
- [ ] IVectorRepository interface defined
- [ ] Similarity search with cosine distance
- [ ] Filtering by tipos_fundo, etapas_wizard, campos_relacionados
- [ ] Filter by active documents only
- [ ] Returns score with results
- [ ] Proper indexing for performance

## Test Plan

### Integration Tests

```csharp
public class VectorRepositoryTests
{
    [Fact]
    public async Task SearchSimilar_ReturnsTopKResults()
    {
        // Insert test chunks with embeddings
        // Search with query embedding
        // Assert correct number of results
    }

    [Fact]
    public async Task SearchSimilar_FiltersCorrectly()
    {
        // Insert chunks with different metadata
        // Search with filters
        // Assert only matching results returned
    }
}
```

### Manual Testing

1. Insert chunks with embeddings
2. Run similarity search via API
3. Verify results are ranked by similarity
4. Test with filters

## Dependencies

- Slice 13: Document Schema
- Slice 16: Embedding Service

## Estimated Effort

Medium - pgvector integration and query optimization
