# Slice 17: Vector Storage (Deferred - Phase 5)

## Objetivo

Configurar pgvector para busca por similaridade e criar repositório para operações vetoriais.

---

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor |
|-----------|-----------|-------|
| **Banco de Dados** | PostgreSQL com extensão pgvector | Habilitada |
| **Distância Vetorial** | Método de similaridade | Cosine distance |
| **Performance** | Indexação vetorial | IVFFlat ou HNSW |
| **Namespace** | Interface | `CoreLedger.Application.Assistente.Interfaces` |
| **Namespace** | Implementação | `CoreLedger.Infrastructure.Repositories` |
| **Dependência** | NuGet Package | `Pgvector.EntityFrameworkCore` |
| **Fase** | Implementação | Phase 5 (Deferred) |

---

## 2. Modelo de Dados

### Interface do Repositório

```csharp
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
```

### DTOs

```csharp
public record ChunkWithScore(ChunkDocumento Chunk, double Score);

public record VectorSearchFilters
{
    public IReadOnlyList<string>? TiposFundo { get; init; }
    public IReadOnlyList<int>? EtapasWizard { get; init; }
    public IReadOnlyList<string>? CamposRelacionados { get; init; }
    public bool ApenasAtivos { get; init; } = true;
}
```

---

## 3. Regras de Negócio

### 3.1 Busca por Similaridade

| Parâmetro | Tipo | Default | Descrição |
|-----------|------|---------|-----------|
| `queryEmbedding` | `float[]` | - | Vetor da consulta (obrigatório) |
| `topK` | `int` | 5 | Número de resultados |
| `filters` | `VectorSearchFilters?` | null | Filtros opcionais |

### 3.2 Filtros de Busca

| Filtro | Comportamento | Quando Aplicar |
|--------|---------------|----------------|
| `ApenasAtivos = true` | Retorna apenas documentos ativos | Default (sempre) |
| `TiposFundo` | Filtra por tipos de fundo específicos | Quando lista não-vazia |
| `EtapasWizard` | Filtra por etapas do wizard | Quando lista não-vazia |
| `CamposRelacionados` | Filtra por campos relacionados | Quando lista não-vazia |

### 3.3 Cálculo de Score

| Métrica | Fórmula | Range |
|---------|---------|-------|
| Distância (pgvector) | `cosine_distance(embedding, queryVector)` | 0 a 2 |
| Score (retornado) | `1 - distance` | -1 a 1 (geralmente 0 a 1) |

### 3.4 Indexação

| Tipo de Índice | Uso Recomendado | Configuração |
|----------------|-----------------|--------------|
| IVFFlat | Datasets médios/grandes (>10k vetores) | `lists = 100` |
| HNSW | Datasets pequenos, busca exata | Default params |
| Sem índice | Desenvolvimento/teste | N/A |

---

## 4. Estrutura Vetorial

```
┌─────────────────────────────────────────────────────┐
│ Vector Repository (IVectorRepository)               │
├─────────────────────────────────────────────────────┤
│                                                     │
│  SearchSimilarAsync(embedding, topK, filters)       │
│    │                                                │
│    ├─ Apply Filters:                               │
│    │  ├─ ApenasAtivos (documento.Ativo)            │
│    │  ├─ TiposFundo                                │
│    │  ├─ EtapasWizard                              │
│    │  └─ CamposRelacionados                        │
│    │                                                │
│    ├─ Similarity Search:                           │
│    │  └─ ORDER BY embedding <=> queryVector        │
│    │     (cosine distance)                         │
│    │                                                │
│    └─ Return: ChunkWithScore[]                     │
│       (Chunk + Score)                              │
│                                                     │
│  AddChunksAsync(chunks)                            │
│    └─ Bulk insert com embeddings                   │
│                                                     │
│  DeleteChunksByDocumentoAsync(documentoId)         │
│    └─ Remove todos os chunks do documento          │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 5. Configuração Técnica

### 5.1 PostgreSQL Extension

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 5.2 EF Core Configuration

```csharp
// OnConfiguring in DbContext
optionsBuilder.UseNpgsql(connectionString, options =>
{
    options.UseVector(); // Enable pgvector
});
```

### 5.3 Índices Recomendados

```sql
-- IVFFlat (após carregar dados iniciais)
CREATE INDEX idx_chunks_embedding ON assistente.chunks_documento
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- HNSW (busca exata, datasets pequenos)
CREATE INDEX idx_chunks_embedding_exact ON assistente.chunks_documento
    USING hnsw (embedding vector_cosine_ops);
```

---

## 6. Testes Requeridos

### Integration Tests

| Teste | Cenário | Validação |
|-------|---------|-----------|
| **SearchSimilar_ReturnsTopKResults** | Inserir chunks com embeddings, buscar por embedding de consulta | Retorna exatamente `topK` resultados |
| **SearchSimilar_OrdersByScore** | Inserir chunks com embeddings conhecidos | Resultados ordenados por score descendente |
| **SearchSimilar_FiltersCorrectly** | Inserir chunks com diferentes metadados | Apenas chunks que atendem filtros retornados |
| **SearchSimilar_OnlyActiveDocuments** | Inserir chunks de documentos ativos e inativos | Retorna apenas chunks de documentos ativos quando `ApenasAtivos = true` |
| **SearchSimilar_FiltersByTiposFundo** | Inserir chunks com diferentes tipos de fundo | Retorna apenas chunks dos tipos especificados |
| **SearchSimilar_FiltersByEtapasWizard** | Inserir chunks com diferentes etapas | Retorna apenas chunks das etapas especificadas |
| **SearchSimilar_FiltersByCamposRelacionados** | Inserir chunks com diferentes campos | Retorna apenas chunks dos campos especificados |
| **AddChunksAsync_InsertsCorrectly** | Adicionar lista de chunks | Chunks inseridos no banco com embeddings |
| **DeleteChunksByDocumentoAsync_RemovesAll** | Inserir chunks de múltiplos documentos, deletar por ID | Apenas chunks do documento especificado removidos |

### Manual Testing

| Passo | Ação | Resultado Esperado |
|-------|------|-------------------|
| 1 | Inserir chunks com embeddings via API | Chunks salvos no banco |
| 2 | Executar busca por similaridade via API | Resultados ordenados por score |
| 3 | Aplicar filtro por `TiposFundo` | Apenas chunks dos tipos especificados |
| 4 | Aplicar filtro por `EtapasWizard` | Apenas chunks das etapas especificadas |

---

## 7. Referências

| Tipo | Caminho |
|------|---------|
| **Schema** | `docs/specs/fundoai/13_document_schema_lean.md` |
| **Embedding Service** | `docs/specs/fundoai/16_embedding_service_lean.md` |
| **DbContext Pattern** | `libs/core-ledger-dotnet/CoreLedger.Infrastructure/Data/CoreLedgerDbContext.cs` |
| **Repository Pattern** | Outros repositórios em `CoreLedger.Infrastructure/Repositories/` |
| **pgvector Docs** | https://github.com/pgvector/pgvector |
| **Pgvector.EntityFrameworkCore** | https://github.com/pgvector/pgvector-dotnet |

---

## 8. Checklist de Validação

### Setup
- [ ] Extensão pgvector habilitada no PostgreSQL
- [ ] Verificar instalação com `SELECT * FROM pg_extension WHERE extname = 'vector'`
- [ ] NuGet package `Pgvector.EntityFrameworkCore` instalado
- [ ] `UseVector()` configurado no DbContext

### Interface
- [ ] `IVectorRepository` definida em `CoreLedger.Application.Assistente.Interfaces`
- [ ] Métodos assíncronos com `CancellationToken`
- [ ] `ChunkWithScore` record definido
- [ ] `VectorSearchFilters` record definido com valores default corretos

### Implementação
- [ ] `VectorRepository` implementa `IVectorRepository`
- [ ] Busca usa `CosineDistance` para similaridade
- [ ] Resultados ordenados por distância crescente (score decrescente)
- [ ] Conversão de distância para score: `1 - distance`
- [ ] Filtro `ApenasAtivos = true` aplicado por default
- [ ] Filtros opcionais aplicados apenas quando listas não-vazias
- [ ] `AddChunksAsync` usa `AddRangeAsync` + `SaveChangesAsync`
- [ ] `DeleteChunksByDocumentoAsync` usa `ExecuteDeleteAsync`

### Performance
- [ ] Índice IVFFlat ou HNSW criado na coluna `embedding`
- [ ] Índice criado APÓS carregar dados iniciais (para IVFFlat)
- [ ] Operador `vector_cosine_ops` especificado no índice

### Testes
- [ ] Testes de integração para busca por similaridade
- [ ] Testes de filtros (tipos fundo, etapas, campos)
- [ ] Testes de ordenação por score
- [ ] Testes de CRUD (add, delete)
- [ ] Teste manual via API executado com sucesso

### Dependências
- [ ] Slice 13 (Document Schema) implementado
- [ ] Slice 16 (Embedding Service) implementado
- [ ] Tabela `assistente.chunks_documento` existe com coluna `embedding`
