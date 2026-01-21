# Slice 11: Pure Model Assistente Service (Lean)

## 1. Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| **Localização** | `libs/core-ledger-dotnet/CoreLedger.Application/Assistente/Services/` |
| **Namespace** | `CoreLedger.Application.Assistente.Services` |
| **Padrão** | Implementar `IAssistenteService` existente |
| **Dependências** | `ILlmService`, `StaticAssistenteService` (fallback) |
| **Feature Flag** | `Assistente:PureModel:Enabled` (default: `true`) |
| **Fallback Obrigatório** | Todo erro deve retornar dicas estáticas |
| **Logging** | Registrar todas as chamadas LLM com tokens e falhas |

## 2. Modelo de Dados

### Service Interface (já existe - Slice 08)
```csharp
public interface IAssistenteService
{
    Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default);
    Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo = null,
        string? publicoAlvo = null, CancellationToken ct = default);
    Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default);
}
```

### Configuration Model
```csharp
public class PureModelOptions
{
    public const string Section = "Assistente:PureModel";

    public bool Enabled { get; init; } = true;
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public int MaxDicas { get; init; } = 3;
}
```

### DicasResponse Extension
```csharp
public record DicasResponse
{
    public required IReadOnlyList<DicaDto> Dicas { get; init; }
    public string? CacheKey { get; init; }
    public bool TemMaisDicas { get; init; }
    public string Fonte { get; init; } = "static"; // NEW: "static", "claude", "rag"
}
```

## 3. Regras de Negócio

### Normalização de Tipo de Dica

| Input LLM | Output Normalizado |
|-----------|-------------------|
| `"referencia"` ou `"referência"` | `"referencia"` |
| `"sugestao"` ou `"sugestão"` | `"sugestao"` |
| `"alerta"` | `"alerta"` |
| `"informacao"` ou `"informação"` | `"informacao"` |
| Qualquer outro | `"informacao"` (default) |

### Cálculo de Relevância

| Posição na Lista | Relevância |
|------------------|-----------|
| 1ª dica | 0.90 |
| 2ª dica | 0.85 |
| 3ª dica | 0.80 |
| 4ª dica | 0.75 |
| **Fórmula** | `0.9 - (index * 0.05)` |

### Geração de ID para Dicas LLM

| Campo | Valor |
|-------|-------|
| Formato | `"llm-{etapa}-{index:D3}"` |
| Exemplo (etapa 5, 1ª dica) | `"llm-5-000"` |
| Exemplo (etapa 5, 2ª dica) | `"llm-5-001"` |

### Estratégia de Fallback

| Condição | Ação |
|----------|------|
| LLM lança exceção | Retornar dicas estáticas |
| LLM retorna `null` | Retornar dicas estáticas |
| LLM retorna array vazio | Retornar dicas estáticas |
| Fonte após fallback | `"static"` |
| Fonte após sucesso LLM | `"claude"` |

### Opções de LLM

| Parâmetro | Valor Default | Origem |
|-----------|---------------|--------|
| Temperature | 0.7 | `PureModelOptions.Temperature` |
| MaxTokens | 1024 | `PureModelOptions.MaxTokens` |
| System Prompt | (fixo) | `DicasPromptTemplate.SystemPrompt` |
| User Prompt | (dinâmico) | `DicasPromptTemplate.BuildUserPrompt(...)` |

## 4. Estrutura Arquitetural

```
┌─────────────────────────────────────────────────────┐
│         PureModelAssistenteService                  │
│         implements IAssistenteService               │
├─────────────────────────────────────────────────────┤
│                                                     │
│  DicasRequest                                       │
│       │                                             │
│       ├──▶ BuildUserPrompt()                        │
│       │         │                                   │
│       │         ▼                                   │
│       │    ILlmService.GenerateStructuredAsync()    │
│       │         │                                   │
│       │         ├──▶ Success: LlmDicasResponse      │
│       │         │         │                         │
│       │         │         ▼                         │
│       │         │    MapLlmDicasToDto()             │
│       │         │         │                         │
│       │         │         ▼                         │
│       │         │    DicasResponse (fonte="claude") │
│       │         │                                   │
│       │         └──▶ Failure: Exception/Null        │
│       │                   │                         │
│       └───────────────────┘                         │
│                           │                         │
│                           ▼                         │
│              StaticAssistenteService.ObterDicas()   │
│                           │                         │
│                           ▼                         │
│              DicasResponse (fonte="static")         │
│                                                     │
└─────────────────────────────────────────────────────┘
```

## 5. Dependency Injection

### Registro Condicional

| Configuração | Implementação Registrada |
|--------------|-------------------------|
| `Assistente:PureModel:Enabled = true` | `PureModelAssistenteService` |
| `Assistente:PureModel:Enabled = false` | `StaticAssistenteService` |
| `StaticAssistenteService` | **Sempre registrado** (usado como fallback) |

### Método de Registro
```csharp
public static IServiceCollection AddAssistenteServices(
    this IServiceCollection services,
    IConfiguration configuration)
```

## 6. Testes Requeridos

### Unit Tests: Cenários de Sucesso
- LLM retorna resposta válida → mapeia dicas corretamente
- Dicas mapeadas têm IDs únicos no formato esperado
- Tipos de dica são normalizados (acentos removidos)
- Relevância é calculada por posição
- Campo `fonte` é definido como `"claude"`

### Unit Tests: Cenários de Fallback
- LLM lança `HttpRequestException` → usa serviço estático
- LLM retorna `null` → usa serviço estático
- LLM retorna array vazio → usa serviço estático
- Campo `fonte` é definido como `"static"` após fallback
- Dicas estáticas são retornadas em todos os cenários de erro

### Unit Tests: Normalização
- `"referência"` → `"referencia"`
- `"sugestão"` → `"sugestao"`
- `"informação"` → `"informacao"`
- `"ALERTA"` → `"alerta"` (case-insensitive)
- `"unknown"` → `"informacao"` (default)

### Integration Tests
- Endpoint `/api/v1/assistente/dicas` retorna dicas do Claude
- Response inclui campo `fonte: "claude"`
- Teste requer `ANTHROPIC_API_KEY` (skip se não disponível)
- Validar estrutura completa de `DicasResponse`

### Manual Testing
- Configurar API key: `export ANTHROPIC_API_KEY=...`
- Testar etapa 5, tipo Multimercado, Investidor Qualificado
- Verificar dicas retornadas têm conteúdo relevante
- Verificar campo `fonte: "claude"`
- Testar com feature flag desabilitado → fonte deve ser `"static"`

## 7. Referências

| Arquivo | Propósito |
|---------|-----------|
| `Slice 08: Backend Controller` | Interface `IAssistenteService` e `DicasRequest/Response` |
| `Slice 10: LLM Service` | Interface `ILlmService` e `LlmOptions` |
| `DicasPromptTemplate` (Slice 10) | System/User prompts e método `BuildUserPrompt()` |
| `StaticAssistenteService` (Slice 08) | Implementação de fallback |
| `appsettings.json` | Configuração `Assistente:PureModel` |

## 8. Checklist de Validação

### Implementação
- [ ] `PureModelAssistenteService` implementa `IAssistenteService`
- [ ] Construtor injeta `ILlmService`, `StaticAssistenteService`, `IOptions<PureModelOptions>`, `ILogger`
- [ ] Método `ObterDicasAsync` constrói prompt com `DicasPromptTemplate.BuildUserPrompt()`
- [ ] Chamada LLM usa `GenerateStructuredAsync<LlmDicasResponse>`
- [ ] Opções LLM (temperature, maxTokens) vêm de `PureModelOptions`
- [ ] Mapeamento de dicas cria IDs no formato `"llm-{etapa}-{index:D3}"`
- [ ] Normalização de tipos remove acentos e converte para lowercase
- [ ] Relevância calculada como `0.9 - (index * 0.05)`

### Fallback
- [ ] Todo erro (exception, null, array vazio) cai em `StaticAssistenteService`
- [ ] Fallback nunca lança exceção para o frontend
- [ ] Campo `fonte` é `"claude"` no sucesso e `"static"` no fallback
- [ ] Método `RegistrarFeedbackAsync` delega para `StaticAssistenteService`

### Configuração
- [ ] `PureModelOptions` registrado com `IOptions<>`
- [ ] Feature flag `Assistente:PureModel:Enabled` controla DI
- [ ] `StaticAssistenteService` sempre registrado (para fallback)
- [ ] DI registra implementação correta baseado em feature flag

### Logging
- [ ] Log de início com etapa e tipo de fundo
- [ ] Log de sucesso com quantidade de dicas geradas
- [ ] Log de warning quando LLM retorna vazio
- [ ] Log de erro com exception completa antes de fallback

### Testes
- [ ] Unit tests cobrem sucesso, fallback e normalização
- [ ] Integration test valida endpoint completo com Claude
- [ ] Teste de normalização cobre todos os tipos de dica
- [ ] Mock de `ILlmService` em todos os unit tests

### Compatibilidade
- [ ] `AssistenteController` funciona sem mudanças
- [ ] Campo `Fonte` adicionado a `DicasResponse`
- [ ] Frontend não precisa mudar para usar nova implementação
- [ ] Possível adicionar `RagAssistenteService` no futuro com mesma interface
