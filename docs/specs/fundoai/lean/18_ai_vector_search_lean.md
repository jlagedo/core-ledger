# Slice 18: Vector Search Service (Deferred - Phase 5)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor/Descrição |
|-----------|-----------|-----------------|
| Localização | Namespace Interface | `CoreLedger.Application.Assistente.Interfaces` |
| Localização | Namespace Implementação | `CoreLedger.Infrastructure.Services` |
| Tecnologia | Cache | Redis (IDistributedCache) |
| Tecnologia | Serialização | System.Text.Json |
| Performance | TTL do Cache | 30 minutos |
| Performance | Fator de Busca | topK × 2 (para deduplicação) |
| Performance | Max Chunks por Documento | 2 |
| Dependências | Embedding Service | Slice 16 |
| Dependências | Vector Repository | Slice 17 |

## 2. Modelo de Dados

### Interface Principal

```csharp
public interface IVectorSearchService
{
    Task<IReadOnlyList<SearchResult>> SearchAsync(
        string query,
        int topK = 5,
        VectorSearchFilters? filters = null,
        CancellationToken ct = default);
}
```

### Modelo de Resultado

```csharp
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

## 3. Regras de Negócio

### 3.1 Pipeline de Busca

| Etapa | Operação | Objetivo |
|-------|----------|----------|
| 1 | Verificar cache | Evitar reprocessamento |
| 2 | Preprocessar query | Normalizar entrada |
| 3 | Gerar embedding | Converter texto em vetor |
| 4 | Buscar vetores | Recuperar topK × 2 chunks |
| 5 | Deduplicate | Agrupar por documento, max 2 chunks |
| 6 | Ranking final | Ordenar por score, retornar topK |
| 7 | Armazenar cache | Persistir resultados |

### 3.2 Preprocessamento de Query

| Operação | Descrição |
|----------|-----------|
| Trim | Remover espaços iniciais/finais |
| Normalização | Substituir múltiplos espaços por um único |

### 3.3 Deduplicação

| Regra | Valor |
|-------|-------|
| Agrupamento | Por `DocumentoId` |
| Chunks por Documento | Máximo 2 |
| Ordenação | Por `Score` descendente |
| Resultado Final | Top K após deduplicação |

### 3.4 Geração de Cache Key

| Componente | Fonte |
|------------|-------|
| Prefixo | `vsearch:` |
| Query Hash | `query.GetHashCode()` |
| TopK | Valor do parâmetro |
| Filter Hash | JSON serializado dos filtros ou `nofilter` |

### 3.5 Mapeamento de Etapas (Contexto)

| Etapa | Label |
|-------|-------|
| 1 | "identificação" |
| 2 | "classificação" |
| 3 | "características" |
| 4 | "parâmetros da cota" |
| 5 | "taxas" |
| 6 | "prazos" |
| 7 | "classes" |
| 8 | "revisão" |
| Outras | "fundo" |

### 3.6 Query Contextual

| Componente | Formato | Obrigatório |
|------------|---------|-------------|
| Etapa | `"Configuração de {etapaLabel} para fundo de investimento"` | Sim |
| Tipo Fundo | `"tipo {tipoFundo}"` | Não |
| Campo Ativo | `"campo {campoAtivo}"` | Não |
| Contexto | `"{chave}: {valor}"` (max 3 pares) | Não |
| Separador | `". "` | Sim |

## 4. Estrutura do Serviço

```
VectorSearchService
│
├── Dependencies
│   ├── IEmbeddingService      → Geração de embeddings
│   ├── IVectorRepository      → Busca vetorial
│   ├── IDistributedCache      → Redis cache
│   └── ILogger                → Observabilidade
│
├── Public API
│   └── SearchAsync()
│       ├── Input: query, topK, filters
│       └── Output: IReadOnlyList<SearchResult>
│
└── Private Methods
    ├── PreprocessQuery()      → Normalização
    └── GenerateCacheKey()     → Chave de cache
```

## 5. Helper: SearchQueryBuilder

```
BuildContextualQuery()
│
├── Inputs
│   ├── etapa: int
│   ├── tipoFundo: string?
│   ├── campoAtivo: string?
│   └── contexto: Dictionary<string, object>?
│
├── Processing
│   ├── GetEtapaLabel(etapa)
│   ├── Adicionar tipo fundo (se presente)
│   ├── Adicionar campo ativo (se presente)
│   └── Adicionar até 3 pares do contexto
│
└── Output
    └── Query contextual (string concatenada com ". ")
```

## 6. Testes Requeridos

### Unit Tests (VectorSearchServiceTests)

#### Caching
- Primeira chamada gera embedding e busca vetores
- Segunda chamada com mesma query retorna cache
- Cache expira após 30 minutos
- Cache diferenciado por filtros diferentes

#### Deduplicação
- Múltiplos chunks do mesmo documento retornam max 2
- Chunks são os de maior score do documento
- Resultado final respeita topK após deduplicação

#### Query Preprocessing
- Remove espaços extras
- Normaliza múltiplos espaços para um único
- Mantém caracteres especiais relevantes

#### Error Handling
- Falha no embedding service propaga exceção
- Falha no vector repository propaga exceção
- Falha no cache não bloqueia busca (fallback)

### Integration Tests

#### End-to-End Search
- Query simples retorna resultados ordenados por score
- Filtros são aplicados corretamente
- Metadados completos em SearchResult

#### SearchQueryBuilder
- Contexto de etapa é adicionado corretamente
- Tipo de fundo é incluído quando presente
- Campo ativo é incluído quando presente
- Contexto limitado a 3 pares
- Separação correta com ". "

## 7. Referências

| Tipo | Caminho |
|------|---------|
| Embedding Service | Slice 16: `IEmbeddingService` |
| Vector Repository | Slice 17: `IVectorRepository` |
| Filtros | Slice 17: `VectorSearchFilters` |
| Cache | ASP.NET Core `IDistributedCache` |

## 8. Checklist de Validação

- [ ] Interface `IVectorSearchService` definida em `CoreLedger.Application.Assistente.Interfaces`
- [ ] Record `SearchResult` com todos os campos obrigatórios
- [ ] Implementação usa `IEmbeddingService` e `IVectorRepository`
- [ ] Cache implementado com TTL de 30 minutos
- [ ] Preprocessamento de query remove espaços extras
- [ ] Cache key inclui hash de query, topK e filtros
- [ ] Busca usa topK × 2 para permitir deduplicação
- [ ] Deduplicação agrupa por `DocumentoId` e limita a 2 chunks
- [ ] Resultado final ordenado por score descendente
- [ ] Resultado final limitado a topK após deduplicação
- [ ] `SearchQueryBuilder.BuildContextualQuery()` implementado
- [ ] Mapeamento de etapas (1-8) para labels em português
- [ ] Query contextual inclui etapa, tipo, campo ativo e contexto
- [ ] Contexto limitado a 3 pares chave-valor
- [ ] Logger registra cache hits e queries
- [ ] Testes unitários cobrem caching e deduplicação
- [ ] Testes de integração cobrem busca end-to-end
- [ ] Documentação de dependências (Slice 16 e 17)
