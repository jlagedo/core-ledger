# Slice 19: RAG Orchestration (Deferred - Phase 5)

## Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| **Localização** | `CoreLedger.Application/Assistente/Services/RagAssistenteService.cs` |
| **Padrão de arquitetura** | Clean Architecture - Application Layer |
| **Implementação de interface** | `IAssistenteService` |
| **Injeção de dependências** | Constructor injection para `IVectorSearchService`, `ILlmService`, `IDistributedCache`, `ILogger` |
| **Fallback obrigatório** | Sempre usar `StaticAssistenteService` em caso de falha |
| **Cache duration** | 1 hora (fixo) |
| **Configuração condicional** | Verificar existência de `OpenAI:ApiKey` no configuration |
| **Feature flag support** | Permitir ativação/desativação via `IFeatureManager` |

## Modelo de Dados

### Interface do Serviço
```csharp
public interface IAssistenteService
{
    Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default);
    Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo, string? publicoAlvo, CancellationToken ct = default);
    Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default);
}
```

### Modelos de Entrada
```csharp
// Request para obtenção contextual de dicas
public class DicasRequest
{
    public int Etapa { get; set; }
    public string? TipoFundo { get; set; }
    public string? ClassificacaoCvm { get; set; }
    public string? PublicoAlvo { get; set; }
    public string? CampoAtivo { get; set; }
    public Dictionary<string, object>? ContextoFormulario { get; set; }
}

// Filtros para vector search
public class VectorSearchFilters
{
    public string[]? TiposFundo { get; set; }
    public int[]? EtapasWizard { get; set; }
    public bool? ApenasAtivos { get; set; }
}

// Opções para LLM
public class LlmOptions
{
    public double Temperature { get; set; }
    public int MaxTokens { get; set; }
}
```

### Modelos de Saída
```csharp
// Resposta do LLM (estruturada)
public class LlmDicasResponse
{
    public List<LlmDica> Dicas { get; set; }
}

public class LlmDica
{
    public string Tipo { get; set; }
    public string Titulo { get; set; }
    public string Conteudo { get; set; }
    public string? Fonte { get; set; }
}

// Resposta final da API
public class DicasResponse
{
    public List<DicaDto> Dicas { get; set; }
    public string CacheKey { get; set; }
    public bool TemMaisDicas { get; set; }
}

public class DicaDto
{
    public string Id { get; set; }
    public string Tipo { get; set; }
    public string Titulo { get; set; }
    public string Conteudo { get; set; }
    public FonteDicaDto? Fonte { get; set; }
    public double Relevancia { get; set; }
    public string[] CamposRelacionados { get; set; }
}

public class FonteDicaDto
{
    public string Documento { get; set; }
    public string? Secao { get; set; }
    public DateTime? DataAtualizacao { get; set; }
}
```

## Regras de Negócio

### Pipeline RAG (Fluxo Sequencial)

| Passo | Ação | Lógica |
|-------|------|--------|
| 1 | Verificar cache | Se cache hit, retornar resposta cacheada |
| 2 | Construir query de busca | Usar `SearchQueryBuilder.BuildContextualQuery()` com dados do request |
| 3 | Executar vector search | Buscar top-5 documentos com filtros por tipo de fundo e etapa |
| 4 | Validar resultados | Se 0 resultados, fallback para serviço estático |
| 5 | Construir prompt LLM | Usar `DicasPromptTemplate.BuildUserPrompt()` com contexto e resultados |
| 6 | Chamar LLM | Temperature=0.5, MaxTokens=1500, resposta estruturada |
| 7 | Validar resposta LLM | Se vazio ou nulo, fallback para serviço estático |
| 8 | Converter resposta | Enriquecer com IDs, relevância, campos relacionados |
| 9 | Cachear resultado | Duração de 1 hora |
| 10 | Retornar resposta | Incluir flag `TemMaisDicas` se resultados > 5 |

### Cálculo de Relevância

| Posição na resposta LLM | Fórmula | Valor |
|--------------------------|---------|-------|
| Primeiro item (i=0) | 1.0 - (0 * 0.1) | 1.0 |
| Segundo item (i=1) | 1.0 - (1 * 0.1) | 0.9 |
| Terceiro item (i=2) | 1.0 - (2 * 0.1) | 0.8 |
| Quarto item (i=3) | 1.0 - (3 * 0.1) | 0.7 |
| Quinto item (i=4) | 1.0 - (4 * 0.1) | 0.6 |

### Parse de Fonte

| Input | Output Documento | Output Secao |
|-------|------------------|--------------|
| `"Instrução CVM 175"` | `"Instrução CVM 175"` | `null` |
| `"Instrução CVM 175, Art. 10"` | `"Instrução CVM 175"` | `"Art. 10"` |
| `null` ou vazio | `null` | `null` |

### Geração de Cache Key

| Campos considerados | Formato |
|---------------------|---------|
| Etapa, TipoFundo, CampoAtivo, ClassificacaoCvm, PublicoAlvo | `rag-dicas:{hash}` onde hash = GetHashCode() do JSON serializado |

### Geração de ID de Dica

| Formato | Exemplo |
|---------|---------|
| `"rag-{etapa}-{index}"` | `"rag-1-0"`, `"rag-2-1"` |

### Fallback Logic

| Cenário | Ação |
|---------|-------|
| Cache miss | Continuar pipeline RAG |
| Vector search retorna 0 resultados | Fallback para `StaticAssistenteService` |
| LLM retorna resposta vazia/nula | Fallback para `StaticAssistenteService` |
| Qualquer exceção no pipeline | Log error + fallback para `StaticAssistenteService` |
| Método `ObterDicasPorEtapaAsync` chamado | Sempre usar `StaticAssistenteService` (pre-fetch sem contexto) |

### Configuração DI

| Condição | Implementação registrada |
|----------|--------------------------|
| `OpenAI:ApiKey` existe no configuration | `RagAssistenteService` |
| `OpenAI:ApiKey` não existe | `StaticAssistenteService` |
| Feature flag "RagAssistente" ativo | `RagAssistenteService` via factory |
| Feature flag "RagAssistente" inativo | `StaticAssistenteService` via factory |

## Estrutura de Fluxo (ASCII)

```
┌─────────────────────────────────────────────────────┐
│          RAG ORCHESTRATION PIPELINE                 │
└─────────────────────────────────────────────────────┘
                          │
                          ▼
                   [Check Cache]
                     │     │
         ┌───────────┘     └──────────┐
         │ HIT                      MISS│
         ▼                              ▼
  [Return Cached]          [Build Search Query]
                                       │
                                       ▼
                          [Vector Search (top-5)]
                                       │
                           ┌───────────┴───────────┐
                           │                       │
                    [0 results]              [>0 results]
                           │                       │
                           ▼                       ▼
                    [FALLBACK]          [Build LLM Prompt]
                           │                       │
                           │                       ▼
                           │            [Call LLM Service]
                           │                       │
                           │           ┌───────────┴──────────┐
                           │           │                      │
                           │      [Empty/null]          [Valid tips]
                           │           │                      │
                           └───────────┤                      ▼
                                       ▼           [Convert & Enrich]
                               [Static Service]              │
                                       │                      ▼
                                       │              [Cache Result]
                                       │                      │
                                       └──────────────────────┘
                                                   │
                                                   ▼
                                            [Return Response]
```

## Testes Requeridos

### Testes Unitários - Happy Path
- Serviço usa vector search e LLM em sequência
- Cache é consultado antes do pipeline
- Cache hit retorna resposta sem chamar search/LLM
- Resposta do LLM é convertida corretamente em DTOs
- IDs de dica são gerados no formato correto
- Relevância é calculada com base na posição
- Response inclui flag `TemMaisDicas` quando aplicável

### Testes Unitários - Fallback
- Vector search retorna 0 resultados → fallback
- LLM retorna null → fallback
- LLM retorna lista vazia → fallback
- Exceção no pipeline → fallback + log de erro
- Método `ObterDicasPorEtapaAsync` sempre usa fallback

### Testes Unitários - Cache
- Cache miss executa pipeline completo
- Resultado é cacheado por 1 hora
- Cache key é gerado corretamente com base no request
- Desserialização do cache funciona corretamente

### Testes Unitários - Parse
- Fonte com documento apenas → retorna documento, seção null
- Fonte com documento e seção → retorna ambos separados
- Fonte vazia/null → retorna null

### Testes Integração
- End-to-end: upload de documento → embeddings → request → tips contextuais
- Service factory respeita feature flag
- DI registration respeita presença de API key

### Testes de Feedback
- Feedback é registrado no log
- DicaId e flag Util são logados corretamente

## Referências

| Arquivo | Propósito |
|---------|-----------|
| `StaticAssistenteService.cs` | Padrão de implementação de `IAssistenteService` |
| `IVectorSearchService.cs` (Slice 18) | Interface de busca vetorial |
| `ILlmService.cs` (Slice 17) | Interface de serviço LLM |
| `SearchQueryBuilder.cs` (Slice 18) | Construção de queries contextuais |
| `DicasPromptTemplate.cs` (Slice 17) | Template de prompts |
| `DicasRequest.cs`, `DicasResponse.cs` (Slice 11) | Contratos da API |

## Checklist de Validação

### Implementação
- [ ] `RagAssistenteService` implementa `IAssistenteService`
- [ ] Constructor injeta `IVectorSearchService`, `ILlmService`, `IDistributedCache`, `ILogger`
- [ ] Constructor instancia `StaticAssistenteService` como fallback
- [ ] Cache duration é `TimeSpan.FromHours(1)`

### Pipeline RAG
- [ ] Cache é verificado antes do pipeline
- [ ] Search query é construído com `SearchQueryBuilder.BuildContextualQuery()`
- [ ] Vector search usa `topK: 5` e filtros por tipo/etapa
- [ ] Fallback em caso de 0 resultados
- [ ] LLM prompt é construído com `DicasPromptTemplate.BuildUserPrompt()`
- [ ] LLM usa `Temperature=0.5` e `MaxTokens=1500`
- [ ] Fallback em caso de resposta LLM vazia/nula

### Enriquecimento de Resposta
- [ ] IDs gerados no formato `"rag-{etapa}-{index}"`
- [ ] Relevância calculada como `1.0 - (index * 0.1)`
- [ ] `CamposRelacionados` populado com `CampoAtivo` quando disponível
- [ ] `Fonte` parseada corretamente (documento, seção)
- [ ] `TemMaisDicas` setado quando `searchResults.Count > 5`

### Cache
- [ ] Cache key gerado com hash dos campos relevantes
- [ ] Resultado cacheado após sucesso do pipeline
- [ ] Desserialização de cache funciona corretamente

### Fallback e Logging
- [ ] Exceções capturadas e logadas
- [ ] Fallback para `StaticAssistenteService` em todos os cenários de falha
- [ ] `ObterDicasPorEtapaAsync` sempre usa fallback
- [ ] `RegistrarFeedbackAsync` loga DicaId e flag Util

### DI e Feature Flags
- [ ] Service registrado condicionalmente baseado em `OpenAI:ApiKey`
- [ ] Factory pattern para feature flag funciona corretamente
- [ ] `StaticAssistenteService` registrado como scoped

### Testes
- [ ] Unit tests cobrem happy path completo
- [ ] Unit tests cobrem todos os cenários de fallback
- [ ] Unit tests cobrem comportamento de cache
- [ ] Integration test end-to-end funciona
- [ ] Feature flag testado
