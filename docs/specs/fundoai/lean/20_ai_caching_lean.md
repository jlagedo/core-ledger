# Slice 20: Caching Layer (Deferred - Phase 6)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor/Descrição |
|-----------|-----------|-----------------|
| **Tecnologia** | Cache distribuído | Redis com StackExchange.Redis |
| **Localização** | Interface | `CoreLedger.Application/Assistente/Interfaces/IAssistenteCacheService.cs` |
| **Localização** | Implementação | `CoreLedger.Infrastructure/Services/RedisCacheService.cs` |
| **Localização** | Cache keys | `CoreLedger.Application/Assistente/CacheKeys.cs` |
| **Configuração** | Connection string | `ConnectionStrings:Redis` em appsettings |
| **Prefixo** | Todas as keys | `CoreLedger:Assistente:` |
| **Serialização** | Formato | JSON com `System.Text.Json` |
| **Dependência** | Slice prerequisite | Slice 11 (Pure Model) ou Slice 19 (RAG) |

## 2. Modelo de Dados

### Interface do Serviço de Cache

```csharp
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

## 3. Regras de Negócio

### Estratégias de Cache Keys

| Tipo de Cache | Método | Formato da Key | TTL | Uso |
|---------------|--------|----------------|-----|-----|
| Step tips (sem contexto) | `StepTips(int etapa, string? tipoFundo)` | `tips:step:{etapa}:{tipoFundo}` | 24 horas | Dicas genéricas por etapa |
| Contextual tips | `ContextualTips(DicasRequest)` | `tips:contextual:{hash}` | 1 hora | Dicas com contexto do fundo |
| Vector search | `VectorSearch(string queryHash, string filterHash)` | `vsearch:{queryHash}:{filterHash}` | 30 minutos | Resultados de busca vetorial |
| Document embedding | `DocumentEmbedding(Guid documentId)` | `embedding:doc:{documentId}` | 7 dias | Embeddings de documentos |

### Hash de Contexto

O hash para `ContextualTips` deve ser calculado com MD5 sobre JSON contendo:
- `Etapa`
- `TipoFundo`
- `ClassificacaoCvm`
- `CampoAtivo`

### Invalidação de Cache

| Evento | Ação | Pattern/Key |
|--------|------|-------------|
| Documento atualizado | Remover todos os tips | `tips:*` |
| Documento atualizado | Remover embedding do documento | `embedding:doc:{documentId}` |
| Startup | Warm cache para steps 1-8 | Tips para todos os tipos de fundo |

### Tipos de Fundo para Cache Warming

| Tipo de Fundo |
|---------------|
| `MULTIMERCADO` |
| `RENDA_FIXA` |
| `ACOES` |
| `FIDC` |

### TTL Padrão

| Operação | TTL |
|----------|-----|
| `SetAsync` sem TTL explícito | 1 hora |
| Cache warming reexecução | 4 horas |
| Delay inicial após startup | 30 segundos |

### Métricas

O serviço deve rastrear:
- `_hits`: contador de acertos (incrementado atomicamente)
- `_misses`: contador de falhas (incrementado atomicamente)
- `HitRate`: `_hits / (_hits + _misses)`

## 4. Estrutura Visual

N/A (este slice é puramente backend)

## 5. Estilo Visual

N/A (este slice é puramente backend)

## 6. Testes Requeridos

### Testes Unitários: RedisCacheService

**Cache Hit/Miss:**
- Get em cache vazio retorna null e incrementa miss
- Set seguido de Get retorna valor e incrementa hit
- Get após expiração do TTL incrementa miss

**Remoção:**
- RemoveAsync remove key específica
- RemoveByPatternAsync remove apenas keys que correspondem ao pattern
- RemoveByPatternAsync não remove keys fora do pattern

**Estatísticas:**
- GetStatsAsync retorna contadores corretos após hits/misses
- HitRate calculado corretamente (0% sem operações, 100% apenas hits, 50% meio a meio)

### Testes Unitários: CacheKeys

**Geração de Keys:**
- StepTips gera formato correto para etapa e tipo
- StepTips com tipoFundo null usa "all"
- ContextualTips gera mesmo hash para mesmo request
- ContextualTips gera hash diferente para requests diferentes

### Testes de Integração

**Redis Connection:**
- Serviço conecta ao Redis na inicialização
- Operações falham graciosamente se Redis indisponível

**Cache Warming:**
- Service executa warming 30s após startup
- Warming pré-carrega tips para todas as etapas/tipos
- Warming reexecuta a cada 4 horas

**Invalidação:**
- DocumentoAtualizadoHandler limpa cache de tips
- DocumentoAtualizadoHandler remove embedding do documento

### Testes Manuais

**Performance:**
1. Fazer request de tip - verificar tempo (miss)
2. Repetir mesmo request - verificar tempo menor (hit)
3. Atualizar documento - verificar cache limpo
4. Repetir request - verificar tempo maior novamente (miss)

**Monitoring:**
1. Acessar endpoint `/cache/stats` (requer role Admin)
2. Verificar contadores de hits/misses
3. Verificar hit rate percentual

## 7. Referências

- StackExchange.Redis documentation: https://stackexchange.github.io/StackExchange.Redis/
- Padrão de DI: `Program.cs` em `apps/core-ledger-api/`
- Event handlers: outros handlers em `CoreLedger.Application/`
- Background services: padrão similar ao Worker existente

## 8. Checklist de Validação

- [ ] `IAssistenteCacheService` criado em `CoreLedger.Application/Assistente/Interfaces/`
- [ ] `RedisCacheService` implementado em `CoreLedger.Infrastructure/Services/`
- [ ] `CacheKeys` com métodos estáticos criado em `CoreLedger.Application/Assistente/`
- [ ] Redis registrado no DI com prefixo `CoreLedger:Assistente:`
- [ ] `RedisCacheService` registrado como singleton
- [ ] Todos os métodos da interface implementados
- [ ] Serialização JSON funcionando (roundtrip de objetos)
- [ ] TTL padrão de 1 hora aplicado quando não especificado
- [ ] Contadores de hits/misses thread-safe (Interlocked)
- [ ] `RemoveByPatternAsync` usa server.Keys corretamente
- [ ] Hash de contexto implementado com MD5 sobre campos corretos
- [ ] `DocumentoAtualizadoHandler` implementado e registrado
- [ ] Handler invalida pattern `tips:*` em atualização
- [ ] Handler invalida embedding do documento específico
- [ ] `CacheWarmingService` herda de `BackgroundService`
- [ ] Warming aguarda 30s após startup
- [ ] Warming itera sobre etapas 1-8 e 4 tipos de fundo
- [ ] Warming reexecuta a cada 4 horas
- [ ] Endpoint `/cache/stats` adicionado ao controller
- [ ] Endpoint requer autorização com role Admin
- [ ] Testes unitários cobrem hit/miss/remove/stats
- [ ] Testes de integração verificam Redis connection
- [ ] Connection string `ConnectionStrings:Redis` documentada
- [ ] Logs de debug para cache set/remove
- [ ] Logs de info para warming e invalidação em massa
