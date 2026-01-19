# Slice 16: LLM Service

## Objective

Create a service for generating contextual tips using an LLM (Claude/GPT) with structured output.

## Scope

- LLM provider interface and implementation
- Prompt templates for tip generation
- Structured JSON output parsing
- Rate limiting and error handling

## Technical Details

### Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/ILlmService.cs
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

public record LlmResponse(string Content, int PromptTokens, int CompletionTokens);

public record LlmOptions
{
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1000;
    public string? Model { get; init; }
}
```

### Azure OpenAI Implementation

```csharp
// CoreLedger.Infrastructure/Services/AzureOpenAILlmService.cs
namespace CoreLedger.Infrastructure.Services;

using Azure.AI.OpenAI;

public class AzureOpenAILlmService : ILlmService
{
    private readonly OpenAIClient _client;
    private readonly string _deploymentName;
    private readonly ILogger<AzureOpenAILlmService> _logger;

    public AzureOpenAILlmService(
        IOptions<OpenAIOptions> options,
        ILogger<AzureOpenAILlmService> logger)
    {
        _client = new OpenAIClient(
            new Uri(options.Value.Endpoint),
            new AzureKeyCredential(options.Value.ApiKey));
        _deploymentName = options.Value.ChatDeployment;
        _logger = logger;
    }

    public async Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default)
    {
        options ??= new LlmOptions();

        var chatOptions = new ChatCompletionsOptions(options.Model ?? _deploymentName, new[]
        {
            new ChatRequestSystemMessage(systemPrompt),
            new ChatRequestUserMessage(userPrompt)
        })
        {
            Temperature = (float)options.Temperature,
            MaxTokens = options.MaxTokens
        };

        var response = await _client.GetChatCompletionsAsync(chatOptions, ct);
        var completion = response.Value;

        _logger.LogDebug(
            "LLM response: {Tokens} tokens (prompt: {PromptTokens}, completion: {CompletionTokens})",
            completion.Usage.TotalTokens,
            completion.Usage.PromptTokens,
            completion.Usage.CompletionTokens);

        return new LlmResponse(
            completion.Choices[0].Message.Content,
            completion.Usage.PromptTokens,
            completion.Usage.CompletionTokens);
    }

    public async Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class
    {
        var response = await GenerateAsync(systemPrompt, userPrompt, options, ct);

        try
        {
            // Extract JSON from response
            var json = ExtractJson(response.Content);
            return JsonSerializer.Deserialize<T>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Failed to parse LLM response as JSON: {Content}", response.Content);
            return null;
        }
    }

    private static string ExtractJson(string content)
    {
        // Handle markdown code blocks
        var match = Regex.Match(content, @"```(?:json)?\s*([\s\S]*?)```");
        if (match.Success)
        {
            return match.Groups[1].Value.Trim();
        }

        // Try to find JSON object
        var start = content.IndexOf('{');
        var end = content.LastIndexOf('}');
        if (start >= 0 && end > start)
        {
            return content.Substring(start, end - start + 1);
        }

        return content;
    }
}
```

### Prompt Templates

```csharp
// CoreLedger.Application/Assistente/Prompts/DicasPromptTemplate.cs
namespace CoreLedger.Application.Assistente.Prompts;

public static class DicasPromptTemplate
{
    public const string SystemPrompt = """
        Você é um assistente especializado em fundos de investimento brasileiros.
        Sua tarefa é fornecer dicas práticas e relevantes para otimizar a configuração
        do fundo durante o cadastro.

        ## Regras
        1. Forneça 2-3 dicas relevantes para o contexto atual
        2. Cada dica deve ser prática e acionável
        3. Cite a fonte quando aplicável
        4. Use linguagem clara e profissional
        5. NÃO faça validações de regras - apenas sugestões de otimização
        6. Foque em melhores práticas do mercado brasileiro
        7. Use **negrito** para destacar termos importantes

        ## Formato de Resposta (JSON)
        {
          "dicas": [
            {
              "tipo": "referencia|sugestao|alerta|informacao",
              "titulo": "Título curto e descritivo",
              "conteudo": "Conteúdo da dica com formatação markdown",
              "fonte": "Nome do documento, seção (se aplicável)"
            }
          ]
        }
        """;

    public static string BuildUserPrompt(
        int etapa,
        string? tipoFundo,
        string? classificacaoCvm,
        string? publicoAlvo,
        string? campoAtivo,
        Dictionary<string, object>? contextoFormulario,
        IEnumerable<SearchResult> documentosRelevantes)
    {
        var builder = new StringBuilder();

        builder.AppendLine("## Contexto do Fundo");
        builder.AppendLine($"- Etapa atual: {etapa} ({GetEtapaLabel(etapa)})");

        if (!string.IsNullOrEmpty(tipoFundo))
            builder.AppendLine($"- Tipo: {tipoFundo}");
        if (!string.IsNullOrEmpty(classificacaoCvm))
            builder.AppendLine($"- Classificação CVM: {classificacaoCvm}");
        if (!string.IsNullOrEmpty(publicoAlvo))
            builder.AppendLine($"- Público Alvo: {publicoAlvo}");
        if (!string.IsNullOrEmpty(campoAtivo))
            builder.AppendLine($"- Campo em foco: {campoAtivo}");

        if (contextoFormulario?.Any() == true)
        {
            builder.AppendLine("\n## Valores Preenchidos");
            foreach (var (key, value) in contextoFormulario)
            {
                if (value is not null)
                    builder.AppendLine($"- {key}: {value}");
            }
        }

        builder.AppendLine("\n## Base de Conhecimento (Melhores Práticas)");
        foreach (var doc in documentosRelevantes)
        {
            builder.AppendLine($"\n[{doc.DocumentoNome}]");
            builder.AppendLine(doc.Content);
        }

        builder.AppendLine("\nGere as dicas em formato JSON.");

        return builder.ToString();
    }

    private static string GetEtapaLabel(int etapa) => etapa switch
    {
        1 => "Identificação",
        2 => "Classificação",
        3 => "Características",
        4 => "Parâmetros da Cota",
        5 => "Taxas",
        6 => "Prazos",
        7 => "Classes",
        8 => "Revisão",
        _ => "Fundo"
    };
}
```

### Response Model

```csharp
// CoreLedger.Application/Assistente/DTOs/LlmDicasResponse.cs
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

## Acceptance Criteria

- [ ] ILlmService interface defined
- [ ] Azure OpenAI implementation
- [ ] Structured JSON output support
- [ ] Prompt templates for dicas generation
- [ ] Token usage logging
- [ ] JSON extraction from markdown blocks
- [ ] Error handling for parsing failures

## Test Plan

### Unit Tests

```csharp
public class AzureOpenAILlmServiceTests
{
    [Fact]
    public void ExtractJson_FromMarkdownBlock_ReturnsJson()
    {
        var content = "Here's the response:\n```json\n{\"key\": \"value\"}\n```";
        var json = ExtractJson(content);
        Assert.Contains("\"key\"", json);
    }

    [Fact]
    public async Task GenerateStructuredAsync_ParsesResponse()
    {
        // Mock client
        // Assert parsed object
    }
}
```

## Dependencies

- None (can be developed in parallel)

## Estimated Effort

Medium - LLM integration and prompt engineering
