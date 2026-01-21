# Slice 16: Embedding Service (Deferred - Phase 5)

## Objective

Create a service to generate text embeddings using an LLM provider (OpenAI/Azure OpenAI).

## Scope

- Embedding service interface and implementation
- Text chunking strategy
- Integration with OpenAI ada-002 or similar model
- Batch processing for efficiency

## Technical Details

### Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IEmbeddingService.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IEmbeddingService
{
    Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken ct = default);
    Task<IReadOnlyList<float[]>> GenerateEmbeddingsAsync(IEnumerable<string> texts, CancellationToken ct = default);
    int MaxTokens { get; }
    int EmbeddingDimensions { get; }
}
```

### OpenAI Implementation

```csharp
// CoreLedger.Infrastructure/Services/OpenAIEmbeddingService.cs
namespace CoreLedger.Infrastructure.Services;

using Azure.AI.OpenAI;
using Microsoft.Extensions.Options;

public class OpenAIEmbeddingService : IEmbeddingService
{
    private readonly OpenAIClient _client;
    private readonly string _deploymentName;
    private readonly ILogger<OpenAIEmbeddingService> _logger;

    public int MaxTokens => 8191; // ada-002 limit
    public int EmbeddingDimensions => 1536;

    public OpenAIEmbeddingService(
        IOptions<OpenAIOptions> options,
        ILogger<OpenAIEmbeddingService> logger)
    {
        _client = new OpenAIClient(new Uri(options.Value.Endpoint), new AzureKeyCredential(options.Value.ApiKey));
        _deploymentName = options.Value.EmbeddingDeployment;
        _logger = logger;
    }

    public async Task<float[]> GenerateEmbeddingAsync(string text, CancellationToken ct = default)
    {
        var result = await GenerateEmbeddingsAsync(new[] { text }, ct);
        return result[0];
    }

    public async Task<IReadOnlyList<float[]>> GenerateEmbeddingsAsync(IEnumerable<string> texts, CancellationToken ct = default)
    {
        var textList = texts.ToList();
        _logger.LogDebug("Generating embeddings for {Count} texts", textList.Count);

        var options = new EmbeddingsOptions(_deploymentName, textList);
        var response = await _client.GetEmbeddingsAsync(options, ct);

        return response.Value.Data
            .OrderBy(e => e.Index)
            .Select(e => e.Embedding.ToArray())
            .ToList();
    }
}
```

### Text Chunking Service

```csharp
// CoreLedger.Application/Assistente/Services/TextChunkingService.cs
namespace CoreLedger.Application.Assistente.Services;

public interface ITextChunkingService
{
    IReadOnlyList<TextChunk> ChunkText(string text, int maxChunkSize = 1000, int overlap = 100);
}

public record TextChunk(string Content, int Position, int StartOffset, int EndOffset);

public class TextChunkingService : ITextChunkingService
{
    public IReadOnlyList<TextChunk> ChunkText(string text, int maxChunkSize = 1000, int overlap = 100)
    {
        var chunks = new List<TextChunk>();
        var sentences = SplitIntoSentences(text);

        var currentChunk = new StringBuilder();
        var position = 0;
        var startOffset = 0;
        var currentOffset = 0;

        foreach (var sentence in sentences)
        {
            if (currentChunk.Length + sentence.Length > maxChunkSize && currentChunk.Length > 0)
            {
                chunks.Add(new TextChunk(
                    currentChunk.ToString().Trim(),
                    position++,
                    startOffset,
                    currentOffset));

                // Keep overlap
                var overlapText = GetOverlapText(currentChunk.ToString(), overlap);
                startOffset = currentOffset - overlapText.Length;
                currentChunk.Clear();
                currentChunk.Append(overlapText);
            }

            currentChunk.Append(sentence);
            currentOffset += sentence.Length;
        }

        if (currentChunk.Length > 0)
        {
            chunks.Add(new TextChunk(
                currentChunk.ToString().Trim(),
                position,
                startOffset,
                currentOffset));
        }

        return chunks;
    }

    private static IEnumerable<string> SplitIntoSentences(string text)
    {
        // Split on sentence boundaries while keeping delimiters
        var pattern = @"(?<=[.!?])\s+";
        return Regex.Split(text, pattern);
    }

    private static string GetOverlapText(string text, int maxLength)
    {
        if (text.Length <= maxLength) return text;
        var lastSpace = text.LastIndexOf(' ', text.Length - 1, Math.Min(maxLength, text.Length));
        return lastSpace > 0 ? text.Substring(lastSpace).TrimStart() : text.Substring(text.Length - maxLength);
    }
}
```

### Document Processing Pipeline

```csharp
// CoreLedger.Application/Assistente/Commands/ProcessarDocumentoCommand.cs
public record ProcessarDocumentoCommand(Guid DocumentoId) : IRequest<int>;

public class ProcessarDocumentoCommandHandler : IRequestHandler<ProcessarDocumentoCommand, int>
{
    private readonly IDocumentoRepository _repository;
    private readonly ITextChunkingService _chunkingService;
    private readonly IEmbeddingService _embeddingService;
    private readonly ILogger<ProcessarDocumentoCommandHandler> _logger;

    public async Task<int> Handle(ProcessarDocumentoCommand request, CancellationToken ct)
    {
        var documento = await _repository.GetByIdAsync(request.DocumentoId, ct)
            ?? throw new NotFoundException("Documento não encontrado");

        if (string.IsNullOrEmpty(documento.ConteudoOriginal))
            throw new InvalidOperationException("Documento não possui conteúdo");

        // 1. Chunk the document
        var chunks = _chunkingService.ChunkText(documento.ConteudoOriginal);
        _logger.LogInformation("Document {Id} split into {Count} chunks", documento.Id, chunks.Count);

        // 2. Generate embeddings in batches
        const int batchSize = 20;
        var chunkEntities = new List<ChunkDocumento>();

        for (int i = 0; i < chunks.Count; i += batchSize)
        {
            var batch = chunks.Skip(i).Take(batchSize).ToList();
            var texts = batch.Select(c => c.Content).ToList();

            var embeddings = await _embeddingService.GenerateEmbeddingsAsync(texts, ct);

            for (int j = 0; j < batch.Count; j++)
            {
                var chunk = ChunkDocumento.Create(
                    documento.Id,
                    batch[j].Content,
                    batch[j].Position,
                    documento.TiposFundo,
                    documento.EtapasWizard,
                    documento.CamposRelacionados);

                chunk.SetEmbedding(new Pgvector.Vector(embeddings[j]));
                chunkEntities.Add(chunk);
            }
        }

        // 3. Save chunks
        await _repository.AddChunksAsync(documento.Id, chunkEntities, ct);

        _logger.LogInformation("Processed document {Id} with {Count} chunks", documento.Id, chunkEntities.Count);
        return chunkEntities.Count;
    }
}
```

### Configuration

```csharp
// OpenAIOptions.cs
public class OpenAIOptions
{
    public const string SectionName = "OpenAI";
    public string Endpoint { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string EmbeddingDeployment { get; set; } = "text-embedding-ada-002";
    public string ChatDeployment { get; set; } = "gpt-4";
}
```

```json
// appsettings.json
{
  "OpenAI": {
    "Endpoint": "https://your-resource.openai.azure.com/",
    "ApiKey": "your-api-key",
    "EmbeddingDeployment": "text-embedding-ada-002"
  }
}
```

## Acceptance Criteria

- [ ] IEmbeddingService interface defined
- [ ] OpenAI/Azure OpenAI implementation
- [ ] Text chunking with overlap strategy
- [ ] Batch processing for efficiency
- [ ] Document processing command
- [ ] Configuration via appsettings

## Test Plan

### Unit Tests

```csharp
public class TextChunkingServiceTests
{
    [Fact]
    public void ChunkText_SplitsCorrectly()
    {
        var service = new TextChunkingService();
        var text = "First sentence. Second sentence. Third sentence.";

        var chunks = service.ChunkText(text, maxChunkSize: 30, overlap: 10);

        Assert.True(chunks.Count >= 2);
    }
}
```

### Manual Testing

1. Upload a document
2. Trigger processing
3. Verify chunks created in database
4. Verify embeddings are valid vectors

## Dependencies

- Slice 13: Document Schema
- Slice 14: Document Upload API

## Estimated Effort

Medium - LLM integration and chunking logic
