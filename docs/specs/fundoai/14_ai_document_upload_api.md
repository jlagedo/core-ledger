# Slice 14: Document Upload API (Deferred - Phase 4)

## Objective

Create backend endpoints for uploading and managing knowledge base documents.

## Scope

- Document upload endpoint (multipart/form-data)
- Document listing and details endpoints
- Document activation/deactivation
- File storage (local filesystem for MVP)
- Document CRUD operations

## Technical Details

### File Locations

```
libs/core-ledger-dotnet/
├── CoreLedger.Application/
│   └── Assistente/
│       ├── Commands/
│       │   ├── UploadDocumentoCommand.cs
│       │   ├── AtualizarDocumentoCommand.cs
│       │   └── DesativarDocumentoCommand.cs
│       ├── Queries/
│       │   ├── ListarDocumentosQuery.cs
│       │   └── ObterDocumentoQuery.cs
│       └── Handlers/
│           └── ... (MediatR handlers)
└── CoreLedger.Infrastructure/
    └── Services/
        └── FileStorageService.cs

apps/core-ledger-api/
└── Controllers/
    └── DocumentosConhecimentoController.cs
```

### DTOs

```csharp
// CoreLedger.Application/Assistente/DTOs/DocumentoDto.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record DocumentoDto
{
    public required Guid Id { get; init; }
    public required string Nome { get; init; }
    public required string TipoDocumento { get; init; }
    public required int Versao { get; init; }
    public string? DataPublicacao { get; init; }
    public required string DataUpload { get; init; }
    public Guid? UploadPorUsuarioId { get; init; }
    public required bool Ativo { get; init; }
    public required IReadOnlyList<string> Tags { get; init; }
    public required IReadOnlyList<string> TiposFundo { get; init; }
    public required IReadOnlyList<int> EtapasWizard { get; init; }
    public required IReadOnlyList<string> CamposRelacionados { get; init; }
    public int ChunksCount { get; init; }
}

public record DocumentoListResponse
{
    public required IReadOnlyList<DocumentoDto> Documentos { get; init; }
    public required int Total { get; init; }
    public required int TotalChunks { get; init; }
}

public record UploadDocumentoRequest
{
    public required string Nome { get; init; }
    public required string TipoDocumento { get; init; }
    public string? DataPublicacao { get; init; }
    public IReadOnlyList<string>? Tags { get; init; }
    public IReadOnlyList<string>? TiposFundo { get; init; }
    public IReadOnlyList<int>? EtapasWizard { get; init; }
    public IReadOnlyList<string>? CamposRelacionados { get; init; }
}

public record AtualizarDocumentoRequest
{
    public string? Nome { get; init; }
    public IReadOnlyList<string>? Tags { get; init; }
    public IReadOnlyList<string>? TiposFundo { get; init; }
    public IReadOnlyList<int>? EtapasWizard { get; init; }
    public IReadOnlyList<string>? CamposRelacionados { get; init; }
}
```

### Commands and Queries

```csharp
// CoreLedger.Application/Assistente/Commands/UploadDocumentoCommand.cs
namespace CoreLedger.Application.Assistente.Commands;

using MediatR;
using Microsoft.AspNetCore.Http;

public record UploadDocumentoCommand(
    IFormFile Arquivo,
    string Nome,
    string TipoDocumento,
    DateOnly? DataPublicacao,
    Guid UploadPorUsuarioId,
    IReadOnlyList<string>? Tags,
    IReadOnlyList<string>? TiposFundo,
    IReadOnlyList<int>? EtapasWizard,
    IReadOnlyList<string>? CamposRelacionados
) : IRequest<Guid>;

// Handler
public class UploadDocumentoCommandHandler : IRequestHandler<UploadDocumentoCommand, Guid>
{
    private readonly IFileStorageService _fileStorage;
    private readonly IDocumentoRepository _repository;
    private readonly ILogger<UploadDocumentoCommandHandler> _logger;

    public UploadDocumentoCommandHandler(
        IFileStorageService fileStorage,
        IDocumentoRepository repository,
        ILogger<UploadDocumentoCommandHandler> logger)
    {
        _fileStorage = fileStorage;
        _repository = repository;
        _logger = logger;
    }

    public async Task<Guid> Handle(UploadDocumentoCommand request, CancellationToken ct)
    {
        // Validate file type
        var allowedExtensions = new[] { ".pdf", ".docx", ".md", ".txt" };
        var extension = Path.GetExtension(request.Arquivo.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(extension))
        {
            throw new ValidationException($"Tipo de arquivo não suportado: {extension}");
        }

        // Store file
        var storagePath = await _fileStorage.StoreAsync(
            request.Arquivo.OpenReadStream(),
            request.Arquivo.FileName,
            "documentos-conhecimento",
            ct);

        // Extract text content
        var conteudo = await _fileStorage.ExtractTextAsync(storagePath, ct);

        // Create document entity
        var documento = DocumentoConhecimento.Create(
            request.Nome,
            request.TipoDocumento,
            request.UploadPorUsuarioId,
            request.DataPublicacao);

        documento.SetMetadados(
            request.Tags,
            request.TiposFundo,
            request.EtapasWizard,
            request.CamposRelacionados);

        documento.SetConteudoOriginal(conteudo);

        await _repository.AddAsync(documento, ct);

        _logger.LogInformation(
            "Documento uploaded: {DocumentoId} - {Nome}",
            documento.Id,
            documento.Nome);

        return documento.Id;
    }
}
```

```csharp
// CoreLedger.Application/Assistente/Queries/ListarDocumentosQuery.cs
namespace CoreLedger.Application.Assistente.Queries;

using MediatR;

public record ListarDocumentosQuery(
    string? TipoDocumento = null,
    bool? Ativo = null,
    string? Busca = null,
    int Page = 1,
    int PageSize = 20
) : IRequest<DocumentoListResponse>;

public class ListarDocumentosQueryHandler : IRequestHandler<ListarDocumentosQuery, DocumentoListResponse>
{
    private readonly IDocumentoRepository _repository;

    public ListarDocumentosQueryHandler(IDocumentoRepository repository)
    {
        _repository = repository;
    }

    public async Task<DocumentoListResponse> Handle(ListarDocumentosQuery request, CancellationToken ct)
    {
        var (documentos, total) = await _repository.ListAsync(
            tipoDocumento: request.TipoDocumento,
            ativo: request.Ativo,
            busca: request.Busca,
            page: request.Page,
            pageSize: request.PageSize,
            ct: ct);

        var totalChunks = await _repository.CountChunksAsync(ct);

        return new DocumentoListResponse
        {
            Documentos = documentos.Select(d => d.ToDto()).ToList(),
            Total = total,
            TotalChunks = totalChunks
        };
    }
}
```

### Repository Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IDocumentoRepository.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IDocumentoRepository
{
    Task<DocumentoConhecimento?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<(IReadOnlyList<DocumentoConhecimento> Items, int Total)> ListAsync(
        string? tipoDocumento = null,
        bool? ativo = null,
        string? busca = null,
        int page = 1,
        int pageSize = 20,
        CancellationToken ct = default);
    Task AddAsync(DocumentoConhecimento documento, CancellationToken ct = default);
    Task UpdateAsync(DocumentoConhecimento documento, CancellationToken ct = default);
    Task<int> CountChunksAsync(CancellationToken ct = default);
}
```

### File Storage Service

```csharp
// CoreLedger.Infrastructure/Services/FileStorageService.cs
namespace CoreLedger.Infrastructure.Services;

public interface IFileStorageService
{
    Task<string> StoreAsync(Stream stream, string fileName, string folder, CancellationToken ct = default);
    Task<string> ExtractTextAsync(string path, CancellationToken ct = default);
    Task DeleteAsync(string path, CancellationToken ct = default);
}

public class LocalFileStorageService : IFileStorageService
{
    private readonly string _basePath;
    private readonly ILogger<LocalFileStorageService> _logger;

    public LocalFileStorageService(
        IConfiguration configuration,
        ILogger<LocalFileStorageService> logger)
    {
        _basePath = configuration["Storage:BasePath"] ?? Path.Combine(Path.GetTempPath(), "core-ledger-docs");
        _logger = logger;

        if (!Directory.Exists(_basePath))
        {
            Directory.CreateDirectory(_basePath);
        }
    }

    public async Task<string> StoreAsync(Stream stream, string fileName, string folder, CancellationToken ct = default)
    {
        var folderPath = Path.Combine(_basePath, folder);
        if (!Directory.Exists(folderPath))
        {
            Directory.CreateDirectory(folderPath);
        }

        var uniqueName = $"{Guid.NewGuid()}{Path.GetExtension(fileName)}";
        var filePath = Path.Combine(folderPath, uniqueName);

        using var fileStream = File.Create(filePath);
        await stream.CopyToAsync(fileStream, ct);

        _logger.LogInformation("File stored at: {Path}", filePath);
        return filePath;
    }

    public async Task<string> ExtractTextAsync(string path, CancellationToken ct = default)
    {
        var extension = Path.GetExtension(path).ToLowerInvariant();

        return extension switch
        {
            ".txt" or ".md" => await File.ReadAllTextAsync(path, ct),
            ".pdf" => await ExtractPdfTextAsync(path, ct),
            ".docx" => await ExtractDocxTextAsync(path, ct),
            _ => throw new NotSupportedException($"Extraction not supported for {extension}")
        };
    }

    private Task<string> ExtractPdfTextAsync(string path, CancellationToken ct)
    {
        // Use a PDF library like PdfPig or iTextSharp
        // For MVP, return placeholder
        _logger.LogWarning("PDF extraction not implemented, returning empty string");
        return Task.FromResult(string.Empty);
    }

    private Task<string> ExtractDocxTextAsync(string path, CancellationToken ct)
    {
        // Use DocumentFormat.OpenXml
        // For MVP, return placeholder
        _logger.LogWarning("DOCX extraction not implemented, returning empty string");
        return Task.FromResult(string.Empty);
    }

    public Task DeleteAsync(string path, CancellationToken ct = default)
    {
        if (File.Exists(path))
        {
            File.Delete(path);
            _logger.LogInformation("File deleted: {Path}", path);
        }
        return Task.CompletedTask;
    }
}
```

### Controller

```csharp
// apps/core-ledger-api/Controllers/DocumentosConhecimentoController.cs
namespace CoreLedger.Api.Controllers;

[ApiController]
[Route("api/v1/assistente/documentos")]
[Authorize(Roles = "Admin")]
public class DocumentosConhecimentoController : ControllerBase
{
    private readonly IMediator _mediator;

    public DocumentosConhecimentoController(IMediator mediator)
    {
        _mediator = mediator;
    }

    /// <summary>
    /// Lista documentos da base de conhecimento.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(DocumentoListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<DocumentoListResponse>> Listar(
        [FromQuery] string? tipoDocumento = null,
        [FromQuery] bool? ativo = null,
        [FromQuery] string? busca = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var query = new ListarDocumentosQuery(tipoDocumento, ativo, busca, page, pageSize);
        var result = await _mediator.Send(query, ct);
        return Ok(result);
    }

    /// <summary>
    /// Obtém detalhes de um documento.
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(DocumentoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<DocumentoDto>> ObterPorId(Guid id, CancellationToken ct)
    {
        var query = new ObterDocumentoQuery(id);
        var result = await _mediator.Send(query, ct);

        if (result is null)
            return NotFound();

        return Ok(result);
    }

    /// <summary>
    /// Faz upload de um novo documento.
    /// </summary>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(Guid), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [RequestSizeLimit(20 * 1024 * 1024)] // 20MB
    public async Task<ActionResult<Guid>> Upload(
        [FromForm] IFormFile arquivo,
        [FromForm] UploadDocumentoRequest request,
        CancellationToken ct)
    {
        if (arquivo is null || arquivo.Length == 0)
            return BadRequest("Arquivo é obrigatório");

        var userId = User.GetUserId(); // Extension method

        var command = new UploadDocumentoCommand(
            arquivo,
            request.Nome,
            request.TipoDocumento,
            request.DataPublicacao is not null ? DateOnly.Parse(request.DataPublicacao) : null,
            userId,
            request.Tags,
            request.TiposFundo,
            request.EtapasWizard,
            request.CamposRelacionados);

        var documentoId = await _mediator.Send(command, ct);

        return CreatedAtAction(nameof(ObterPorId), new { id = documentoId }, documentoId);
    }

    /// <summary>
    /// Atualiza metadados de um documento.
    /// </summary>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Atualizar(Guid id, [FromBody] AtualizarDocumentoRequest request, CancellationToken ct)
    {
        var command = new AtualizarDocumentoCommand(id, request);
        await _mediator.Send(command, ct);
        return NoContent();
    }

    /// <summary>
    /// Desativa um documento.
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Desativar(Guid id, CancellationToken ct)
    {
        var command = new DesativarDocumentoCommand(id);
        await _mediator.Send(command, ct);
        return NoContent();
    }
}
```

## Acceptance Criteria

- [ ] GET /api/v1/assistente/documentos - List documents with filtering
- [ ] GET /api/v1/assistente/documentos/{id} - Get document details
- [ ] POST /api/v1/assistente/documentos - Upload document (multipart/form-data)
- [ ] PUT /api/v1/assistente/documentos/{id} - Update document metadata
- [ ] DELETE /api/v1/assistente/documentos/{id} - Deactivate document
- [ ] File storage service implemented
- [ ] Supports PDF, DOCX, MD, TXT files
- [ ] Maximum file size: 20MB
- [ ] Admin-only endpoints

## Test Plan

### Unit Tests

```csharp
public class UploadDocumentoCommandHandlerTests
{
    [Fact]
    public async Task Handle_ValidFile_CreatesDocument()
    {
        // Arrange mock file, services
        // Act
        // Assert document created with correct metadata
    }

    [Fact]
    public async Task Handle_InvalidFileType_ThrowsValidation()
    {
        // Arrange with .exe file
        // Act & Assert throws ValidationException
    }
}
```

### Manual Testing

1. Upload a .md file via Swagger/curl
2. Verify document appears in list
3. Verify file stored on disk
4. Update document tags
5. Deactivate document
6. Verify listing with ativo=false shows document

## Dependencies

- Slice 13: Document Schema

## Estimated Effort

Medium-Large - File handling, CQRS commands, repository
