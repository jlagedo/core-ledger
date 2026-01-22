# Slice 10: LLM Service (Claude Integration) - LEAN

## 1. Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| **Provider** | Anthropic Claude API (v1 Messages API) |
| **Modelo** | `claude-haiku-4-5-20251001` (configurável) |
| **Versão API** | `2023-06-01` |
| **Autenticação** | API Key via header `x-api-key` |
| **Timeout** | 30 segundos (configurável) |
| **Rate Limiting** | Retry policy com backoff exponencial (HTTP 429) |
| **Output Format** | JSON estruturado com fallback para extração |
| **Idioma** | Português brasileiro |
| **Logging** | Token usage (input/output) |
| **Resilience** | Polly retry policy (2 tentativas por padrão) |

## 2. Modelo de Dados

### Interface do Serviço

```csharp
namespace CoreLedger.Application.Assistente.Interfaces;

public interface ILlmService
{
    Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default);

    Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class;
}

public record LlmResponse(string Content, int InputTokens, int OutputTokens);

public record LlmOptions
{
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public string? Model { get; init; }
}
```

### DTOs de Resposta

```csharp
namespace CoreLedger.Application.Assistente.DTOs;

public record LlmDicasResponse
{
    public required IReadOnlyList<LlmDica> Dicas { get; init; }
}

public record LlmDica
{
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public string? Fonte { get; init; }
}
```

### Configuração

```csharp
namespace CoreLedger.Infrastructure.Options;

public class ClaudeOptions
{
    public const string Section = "Claude";
    public required string ApiKey { get; init; }
    public string Model { get; init; } = "claude-haiku-4-5-20251001";
    public int MaxTokens { get; init; } = 1024;
    public double Temperature { get; init; } = 0.7;
    public int TimeoutSeconds { get; init; } = 30;
    public int MaxRetries { get; init; } = 2;
}
```

## 3. Regras de Negócio

### Tipos de Dica

| `tipo` | Uso |
|--------|-----|
| `referencia` | Citação de regulamentação ou norma |
| `sugestao` | Recomendação de melhoria ou otimização |
| `alerta` | Ponto de atenção importante |
| `informacao` | Dado informativo relevante |

### Mapeamento Etapa → Label

| Etapa | Label |
|-------|-------|
| 1 | Identificação |
| 2 | Classificação |
| 3 | Características |
| 4 | Parâmetros da Cota |
| 5 | Taxas |
| 6 | Prazos |
| 7 | Classes |
| 8 | Revisão |

### Regras de Extração de JSON

| Formato do Conteúdo | Estratégia |
|---------------------|------------|
| Markdown code block (```json...```) | Extrair conteúdo entre ``` |
| Texto com JSON no meio | Localizar primeiro `{` ou `[` e último `}` ou `]` |
| JSON puro | Usar direto |

### Política de Retry

| Condição | Ação |
|----------|------|
| HTTP 429 (Rate Limited) | Retry com backoff 2^n segundos |
| Outras falhas HTTP | Throw imediato |
| Max retries | 2 (configurável) |

## 4. Estrutura do Prompt

```
┌─────────────────────────────────────┐
│ SYSTEM PROMPT                       │
├─────────────────────────────────────┤
│ - Papel: Assistente fundos BR       │
│ - Conhecimento: CVM 175, ANBIMA     │
│ - Regras: 2-3 dicas práticas        │
│ - Formato: JSON estruturado         │
│ - Tipos: ref/sugestao/alerta/info   │
└─────────────────────────────────────┘
          ↓
┌─────────────────────────────────────┐
│ USER PROMPT                         │
├─────────────────────────────────────┤
│ ## Contexto do Fundo em Cadastro    │
│ - Etapa atual: X (Label)            │
│ - Tipo de Fundo: ?                  │
│ - Classificação CVM: ?              │
│ - Público Alvo: ?                   │
│                                     │
│ ## Valores Já Preenchidos           │
│ - campo1: valor1                    │
│ - campo2: valor2                    │
│                                     │
│ ## Solicitação                      │
│ - Forneça dicas para etapa X        │
└─────────────────────────────────────┘
          ↓
┌─────────────────────────────────────┐
│ RESPONSE (JSON)                     │
├─────────────────────────────────────┤
│ {                                   │
│   "dicas": [                        │
│     {                               │
│       "tipo": "sugestao",           │
│       "titulo": "...",              │
│       "conteudo": "...",            │
│       "fonte": "..."                │
│     }                               │
│   ]                                 │
│ }                                   │
└─────────────────────────────────────┘
```

## 5. Regras do System Prompt

| Regra | Descrição |
|-------|-----------|
| 1 | Cada dica deve ser prática e imediatamente aplicável |
| 2 | Linguagem clara e profissional em português brasileiro |
| 3 | Usar **negrito** para destacar termos importantes |
| 4 | NÃO fazer validações de regras - apenas otimizações |
| 5 | Focar em melhores práticas reconhecidas |
| 6 | Citar regulamentação específica (ex: "Art. 15 CVM 175") |
| 7 | Considerar tipo de fundo e público-alvo |

## 6. Testes Requeridos

### Testes Unitários

**Extração de JSON**
- [ ] JSON em markdown code block (```json...```)
- [ ] JSON no meio de texto
- [ ] JSON puro sem wrapping
- [ ] Array JSON
- [ ] Objeto JSON

**Geração Estruturada**
- [ ] Resposta válida parseia corretamente
- [ ] Resposta inválida retorna null
- [ ] Logging de erro de parsing
- [ ] Propriedades case-insensitive

**Prompt Template**
- [ ] Contexto completo gera todos os campos
- [ ] Contexto vazio não quebra
- [ ] Formatação de nomes de campos (camelCase → spaced)
- [ ] Mapeamento correto de etapa para label
- [ ] Valores nulos são tratados

### Testes de Integração

**API Real (Skip sem API Key)**
- [ ] Geração com prompt real retorna resposta
- [ ] Token usage é reportado corretamente
- [ ] Timeout é respeitado

**Retry Policy**
- [ ] HTTP 429 dispara retry com backoff
- [ ] Máximo de retries é respeitado
- [ ] Logging de retries acontece

## 7. Referências

### Arquivos do Projeto

| Tipo | Caminho |
|------|---------|
| Interface | `CoreLedger.Application/Assistente/Interfaces/ILlmService.cs` |
| Implementação | `CoreLedger.Infrastructure/Services/ClaudeLlmService.cs` |
| Options | `CoreLedger.Infrastructure/Options/ClaudeOptions.cs` |
| Prompt | `CoreLedger.Application/Assistente/Prompts/DicasPromptTemplate.cs` |
| DTOs | `CoreLedger.Application/Assistente/DTOs/LlmDicasResponse.cs` |

### Dependências NuGet

| Pacote | Versão | Uso |
|--------|--------|-----|
| Polly | 8.x | Retry policy |
| Polly.Extensions.Http | 3.x | HTTP retry helpers |

### Configuração

```json
{
  "Claude": {
    "ApiKey": "${ANTHROPIC_API_KEY}",
    "Model": "claude-haiku-4-5-20251001",
    "MaxTokens": 1024,
    "Temperature": 0.7,
    "TimeoutSeconds": 30,
    "MaxRetries": 2
  }
}
```

### Registro DI

```csharp
services.Configure<ClaudeOptions>(configuration.GetSection(ClaudeOptions.Section));
services.AddHttpClient<ILlmService, ClaudeLlmService>(client =>
{
    client.DefaultRequestHeaders.Add("Accept", "application/json");
});
```

## 8. Checklist de Validação

### Interfaces e Modelos
- [ ] `ILlmService` interface definida com ambos os métodos
- [ ] `LlmResponse` record com Content e tokens
- [ ] `LlmOptions` record com Temperature, MaxTokens, Model
- [ ] `LlmDicasResponse` e `LlmDica` records
- [ ] `ClaudeOptions` class com Section const

### Implementação Core
- [ ] HttpClient configurado com headers Anthropic
- [ ] Timeout configurável aplicado
- [ ] Retry policy com backoff exponencial
- [ ] Handling de HTTP 429 específico
- [ ] Extração de JSON de markdown blocks
- [ ] Extração de JSON de texto livre
- [ ] Parsing case-insensitive
- [ ] Logging de token usage
- [ ] Logging de retries
- [ ] Tratamento de parsing errors (retorna null)

### Prompts
- [ ] System prompt em português
- [ ] System prompt menciona CVM 175 e ANBIMA
- [ ] System prompt define 4 tipos de dica
- [ ] System prompt especifica formato JSON
- [ ] User prompt builder com etapa
- [ ] User prompt builder com contexto opcional
- [ ] User prompt builder com valores preenchidos
- [ ] Mapeamento de etapas correto
- [ ] Formatação de nomes de campos

### Configuração
- [ ] ClaudeOptions registrado no DI
- [ ] API Key lida de environment variable
- [ ] Defaults sensatos configurados
- [ ] HttpClient registrado com typed client

### Testes
- [ ] Testes de extração de JSON (mínimo 3 formatos)
- [ ] Testes de prompt builder (contexto completo e vazio)
- [ ] Teste de integração real (skip sem API key)
- [ ] Mock de HttpClient para testes unitários

### Documentação
- [ ] Nota explicando escolha de Claude vs Azure OpenAI
- [ ] Instruções para teste manual
- [ ] Dependências NuGet listadas
