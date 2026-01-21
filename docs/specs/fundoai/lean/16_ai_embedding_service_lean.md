# Slice 16: Embedding Service (Deferred - Phase 5)

## 1. Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| **Localização** | `CoreLedger.Application/Assistente/Interfaces/IEmbeddingService.cs`<br>`CoreLedger.Infrastructure/Services/OpenAIEmbeddingService.cs`<br>`CoreLedger.Application/Assistente/Services/TextChunkingService.cs` |
| **Padrão de Arquitetura** | Clean Architecture: Interface em Application, Implementação em Infrastructure |
| **Provider LLM** | Azure OpenAI / OpenAI API |
| **Modelo de Embedding** | text-embedding-ada-002 (ou similar) |
| **Dimensão dos Vetores** | 1536 (ada-002) |
| **Limite de Tokens** | 8191 (ada-002) |
| **Processamento** | Batch processing para eficiência |
| **Armazenamento** | Pgvector para vetores |

## 2. Modelo de Dados

### Interface de Embedding
```csharp
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IEmbeddingService
{
    Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken ct = default);
    Task<IReadOnlyList<float[]>> GenerateEmbeddingsAsync(IEnumerable<string> texts, CancellationToken ct = default);
    int MaxTokens { get; }
    int EmbeddingDimensions { get; }
}
```

### Interface de Chunking
```csharp
namespace CoreLedger.Application.Assistente.Services;

public interface ITextChunkingService
{
    IReadOnlyList<TextChunk> ChunkText(string text, int maxChunkSize = 1000, int overlap = 100);
}

public record TextChunk(string Content, int Position, int StartOffset, int EndOffset);
```

### Configuração
```csharp
public class OpenAIOptions
{
    public const string SectionName = "OpenAI";
    public string Endpoint { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string EmbeddingDeployment { get; set; } = "text-embedding-ada-002";
    public string ChatDeployment { get; set; } = "gpt-4";
}
```

### Command
```csharp
public record ProcessarDocumentoCommand(Guid DocumentoId) : IRequest<int>;
```

## 3. Regras de Negócio

### Estratégia de Chunking

| Aspecto | Regra |
|---------|-------|
| **Tamanho do Chunk** | 1000 caracteres (padrão) |
| **Overlap** | 100 caracteres entre chunks consecutivos |
| **Divisão** | Por limites de sentença (`.!?`) |
| **Preservação de Contexto** | Overlap mantém contexto entre chunks |
| **Offset Tracking** | StartOffset e EndOffset rastreiam posição no documento original |

### Processamento em Batch

| Aspecto | Regra |
|---------|-------|
| **Tamanho do Batch** | 20 textos por requisição |
| **Ordem** | Ordenar por Index para manter correspondência |
| **Logging** | Log de quantidade de chunks e sucesso de processamento |
| **Armazenamento** | Salvar todos chunks após processar documento completo |

### Fluxo de Processamento

```
Documento
   |
   v
1. ChunkText (ITextChunkingService)
   |
   v
2. Split em batches de 20
   |
   v
3. GenerateEmbeddingsAsync (IEmbeddingService)
   |
   v
4. Create ChunkDocumento entities
   |
   v
5. SetEmbedding (Pgvector)
   |
   v
6. AddChunksAsync (Repository)
```

### Validações

| Validação | Condição | Erro |
|-----------|----------|------|
| **Documento Existe** | `documento != null` | `NotFoundException: "Documento não encontrado"` |
| **Documento com Conteúdo** | `!string.IsNullOrEmpty(documento.ConteudoOriginal)` | `InvalidOperationException: "Documento não possui conteúdo"` |

## 4. Estrutura Arquitetural

```
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  IEmbeddingService                ITextChunkingService      │
│  ┌──────────────────┐            ┌────────────────────┐    │
│  │ GenerateEmbedding│            │ ChunkText()        │    │
│  │ GenerateEmbeddings            │ - maxChunkSize     │    │
│  │ MaxTokens        │            │ - overlap          │    │
│  │ Dimensions       │            └────────────────────┘    │
│  └──────────────────┘                                      │
│                                                             │
│  ProcessarDocumentoCommandHandler                          │
│  ┌────────────────────────────────────────────────────┐    │
│  │ 1. ChunkText                                       │    │
│  │ 2. Batch chunks (20/batch)                         │    │
│  │ 3. GenerateEmbeddings per batch                    │    │
│  │ 4. Create ChunkDocumento entities                  │    │
│  │ 5. AddChunksAsync                                  │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                             │
                             v
┌─────────────────────────────────────────────────────────────┐
│                  Infrastructure Layer                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  OpenAIEmbeddingService (implements IEmbeddingService)      │
│  ┌────────────────────────────────────────────────────┐    │
│  │ Azure.AI.OpenAI.OpenAIClient                       │    │
│  │ - Endpoint from config                              │    │
│  │ - ApiKey from config                                │    │
│  │ - DeploymentName from config                        │    │
│  └────────────────────────────────────────────────────┘    │
│                                                             │
│  TextChunkingService (implements ITextChunkingService)      │
│  ┌────────────────────────────────────────────────────┐    │
│  │ - SplitIntoSentences (regex)                       │    │
│  │ - GetOverlapText                                   │    │
│  │ - Build chunks with position tracking              │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 5. Testes Requeridos

### Unit Tests

**TextChunkingService**
- Split de texto em chunks respeitando maxChunkSize
- Overlap entre chunks consecutivos
- Divisão por limites de sentença
- Tracking correto de StartOffset/EndOffset
- Handling de textos menores que maxChunkSize
- Handling de textos sem pontuação

**OpenAIEmbeddingService**
- GenerateEmbeddingAsync retorna vetor com dimensão correta (1536)
- GenerateEmbeddingsAsync processa múltiplos textos
- Ordem dos embeddings corresponde à ordem dos textos de entrada
- MaxTokens retorna 8191
- EmbeddingDimensions retorna 1536

**ProcessarDocumentoCommandHandler**
- NotFoundException quando documento não existe
- InvalidOperationException quando documento sem conteúdo
- Chunks criados corretamente com metadados do documento
- Batch processing processa todos chunks
- Embeddings salvos com Pgvector
- Log de informações de processamento

### Integration Tests

- Processamento end-to-end de documento real
- Verificação de chunks no banco de dados
- Validação de vetores Pgvector
- Handling de erros da API OpenAI (rate limit, timeout)

### Manual Testing

1. Upload de documento via API
2. Trigger de processamento com comando
3. Verificar chunks criados na tabela `chunks_documento`
4. Verificar que embeddings são vetores válidos (length = 1536)
5. Testar busca semântica usando os embeddings

## 6. Referências

| Tipo | Localização |
|------|-------------|
| **Entity** | `CoreLedger.Domain/Entities/ChunkDocumento.cs` |
| **Repository** | `CoreLedger.Application/Assistente/Interfaces/IDocumentoRepository.cs` |
| **Schema** | Slice 13: Document Schema |
| **Upload API** | Slice 14: Document Upload API |
| **Pgvector** | `Pgvector.Vector` para armazenamento de embeddings |

## 7. Configuração (appsettings.json)

```json
{
  "OpenAI": {
    "Endpoint": "https://your-resource.openai.azure.com/",
    "ApiKey": "your-api-key",
    "EmbeddingDeployment": "text-embedding-ada-002",
    "ChatDeployment": "gpt-4"
  }
}
```

## 8. Checklist de Validação

- [ ] `IEmbeddingService` interface criada em Application/Assistente/Interfaces
- [ ] `OpenAIEmbeddingService` implementada em Infrastructure/Services
- [ ] Azure.AI.OpenAI client configurado com endpoint e API key
- [ ] `ITextChunkingService` interface criada em Application/Assistente/Services
- [ ] `TextChunkingService` implementa split por sentenças com overlap
- [ ] `ProcessarDocumentoCommand` e Handler implementados
- [ ] Batch processing de 20 textos por requisição
- [ ] Chunks salvos com `ChunkDocumento.SetEmbedding(new Pgvector.Vector(...))`
- [ ] `OpenAIOptions` mapeado para seção "OpenAI" no appsettings
- [ ] Unit tests para TextChunkingService (split, overlap, offsets)
- [ ] Unit tests para ProcessarDocumentoCommandHandler (validações, batch)
- [ ] Integration test end-to-end de processamento de documento
- [ ] Logging de quantidade de chunks e sucesso de processamento
- [ ] Tratamento de exceções (NotFoundException, InvalidOperationException)
- [ ] Dependências de Slice 13 e 14 satisfeitas
