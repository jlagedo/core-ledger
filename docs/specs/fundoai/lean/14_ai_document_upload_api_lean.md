# Slice 14: Document Upload API (Deferred - Phase 4)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor |
|-----------|-----------|-------|
| Tecnologia Backend | Framework | .NET 10 Web API |
| Arquitetura | Padrão | Clean Architecture + CQRS (MediatR) |
| Autenticação | Controle de Acesso | Admin-only endpoints (`[Authorize(Roles = "Admin")]`) |
| Armazenamento | Storage MVP | Local filesystem |
| Upload | Tamanho Máximo | 20MB (`[RequestSizeLimit(20 * 1024 * 1024)]`) |
| Upload | Content-Type | `multipart/form-data` |
| Formatos Suportados | Extensões Permitidas | `.pdf`, `.docx`, `.md`, `.txt` |
| API | Base Path | `/api/v1/assistente/documentos` |
| Camada de Domínio | Entity | `DocumentoConhecimento` (Slice 13) |

## 2. Modelo de Dados

### DTOs

```csharp
// CoreLedger.Application/Assistente/DTOs/DocumentoDto.cs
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

### Interfaces

```csharp
// CoreLedger.Application/Assistente/Interfaces/IDocumentoRepository.cs
public interface IDocumentoRepository
{
    Task<DocumentoConhecimento?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<(IReadOnlyList<DocumentoConhecimento> Items, int Total)> ListAsync(
        string? tipoDocumento, bool? ativo, string? busca,
        int page, int pageSize, CancellationToken ct = default);
    Task AddAsync(DocumentoConhecimento documento, CancellationToken ct = default);
    Task UpdateAsync(DocumentoConhecimento documento, CancellationToken ct = default);
    Task<int> CountChunksAsync(CancellationToken ct = default);
}

// CoreLedger.Infrastructure/Services/IFileStorageService.cs
public interface IFileStorageService
{
    Task<string> StoreAsync(Stream stream, string fileName, string folder, CancellationToken ct = default);
    Task<string> ExtractTextAsync(string path, CancellationToken ct = default);
    Task DeleteAsync(string path, CancellationToken ct = default);
}
```

## 3. Regras de Negócio

### Validações de Upload

| Campo | Regra | Mensagem de Erro |
|-------|-------|------------------|
| `arquivo` | Obrigatório | "Arquivo é obrigatório" |
| `arquivo.Length` | > 0 bytes | "Arquivo é obrigatório" |
| `arquivo.Length` | ≤ 20MB | HTTP 413 (Request Too Large) |
| `arquivo.Extension` | Deve estar em `.pdf`, `.docx`, `.md`, `.txt` | "Tipo de arquivo não suportado: {extension}" |

### Extração de Texto por Tipo de Arquivo

| Extensão | Método | Observações MVP |
|----------|--------|-----------------|
| `.txt` | `File.ReadAllTextAsync` | Implementação direta |
| `.md` | `File.ReadAllTextAsync` | Implementação direta |
| `.pdf` | `ExtractPdfTextAsync` | Placeholder (retorna string vazia + log warning) |
| `.docx` | `ExtractDocxTextAsync` | Placeholder (retorna string vazia + log warning) |

### Armazenamento de Arquivo

| Parâmetro | Valor/Comportamento |
|-----------|---------------------|
| Base Path | `Configuration["Storage:BasePath"]` ou `{TempPath}/core-ledger-docs` |
| Folder | `"documentos-conhecimento"` |
| Nome do Arquivo | `{Guid.NewGuid()}{extension}` |
| Criação de Diretório | Auto-create se não existir |

## 4. Estrutura de API

### Endpoints

| Método | Path | Descrição | Response Type | Auth |
|--------|------|-----------|---------------|------|
| GET | `/api/v1/assistente/documentos` | Lista documentos com filtros | `DocumentoListResponse` | Admin |
| GET | `/api/v1/assistente/documentos/{id}` | Obtém detalhes de um documento | `DocumentoDto` | Admin |
| POST | `/api/v1/assistente/documentos` | Upload de novo documento | `Guid` | Admin |
| PUT | `/api/v1/assistente/documentos/{id}` | Atualiza metadados | `204 No Content` | Admin |
| DELETE | `/api/v1/assistente/documentos/{id}` | Desativa documento | `204 No Content` | Admin |

### Query Parameters (GET /documentos)

| Parâmetro | Tipo | Default | Descrição |
|-----------|------|---------|-----------|
| `tipoDocumento` | string? | null | Filtro por tipo |
| `ativo` | bool? | null | Filtro por status |
| `busca` | string? | null | Busca textual |
| `page` | int | 1 | Número da página |
| `pageSize` | int | 20 | Tamanho da página |

### HTTP Status Codes

| Endpoint | Success | Error Conditions |
|----------|---------|------------------|
| GET /documentos | 200 OK | - |
| GET /documentos/{id} | 200 OK | 404 Not Found |
| POST /documentos | 201 Created | 400 Bad Request, 413 Payload Too Large |
| PUT /documentos/{id} | 204 No Content | 404 Not Found |
| DELETE /documentos/{id} | 204 No Content | 404 Not Found |

## 5. Estrutura de Arquivos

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
│       ├── Handlers/
│       │   └── [MediatR handlers]
│       ├── DTOs/
│       │   └── DocumentoDto.cs
│       └── Interfaces/
│           └── IDocumentoRepository.cs
└── CoreLedger.Infrastructure/
    └── Services/
        ├── IFileStorageService.cs
        └── LocalFileStorageService.cs

apps/core-ledger-api/
└── Controllers/
    └── DocumentosConhecimentoController.cs
```

## 6. Testes Requeridos

### Unit Tests (UploadDocumentoCommandHandler)

- **Cenário Positivo**: Upload de arquivo válido cria documento com metadados corretos
- **Validação de Tipo**: Upload de arquivo com extensão inválida lança `ValidationException`
- **Extração de Conteúdo**: Conteúdo extraído é armazenado em `documento.ConteudoOriginal`
- **Storage**: Arquivo é salvo no filesystem com nome único

### Unit Tests (ListarDocumentosQuery)

- **Listagem Padrão**: Retorna documentos paginados com total correto
- **Filtro por Tipo**: Aplica filtro `tipoDocumento` corretamente
- **Filtro por Status**: Aplica filtro `ativo` corretamente
- **Busca Textual**: Aplica busca em campos relevantes
- **Paginação**: Retorna página e tamanho corretos

### Unit Tests (FileStorageService)

- **Storage**: Arquivo é salvo com Guid único
- **Criação de Diretório**: Cria pasta se não existir
- **Extração TXT/MD**: Retorna conteúdo correto
- **Extração PDF/DOCX (MVP)**: Retorna string vazia e loga warning
- **Delete**: Remove arquivo do filesystem

### Integration Tests (API)

- **Upload via Swagger/Postman**: POST com multipart/form-data retorna 201 Created
- **Listagem**: GET retorna lista paginada
- **Detalhes**: GET /{id} retorna documento correto
- **Atualização**: PUT atualiza metadados
- **Desativação**: DELETE marca documento como inativo
- **Autorização**: Endpoints rejeitam usuários não-Admin com 403 Forbidden

## 7. Referências

- **Entity de Domínio**: Slice 13 - Document Schema (`DocumentoConhecimento`)
- **Padrão CQRS**: Outros controllers em `apps/core-ledger-api/Controllers/`
- **Padrão MediatR**: Handlers existentes em `CoreLedger.Application/`
- **Clean Architecture**: Estrutura em `libs/core-ledger-dotnet/`

## 8. Checklist de Validação

### Backend API
- [ ] Controller `DocumentosConhecimentoController` criado em `apps/core-ledger-api/Controllers/`
- [ ] Atributo `[Authorize(Roles = "Admin")]` aplicado no controller
- [ ] 5 endpoints implementados (GET list, GET by id, POST, PUT, DELETE)
- [ ] POST endpoint aceita `multipart/form-data`
- [ ] `RequestSizeLimit` de 20MB configurado no POST

### CQRS (Commands/Queries)
- [ ] `UploadDocumentoCommand` e handler implementados
- [ ] `AtualizarDocumentoCommand` e handler implementados
- [ ] `DesativarDocumentoCommand` e handler implementados
- [ ] `ListarDocumentosQuery` e handler implementados
- [ ] `ObterDocumentoQuery` e handler implementados

### DTOs
- [ ] `DocumentoDto` com todos os campos obrigatórios
- [ ] `DocumentoListResponse` com `Documentos`, `Total`, `TotalChunks`
- [ ] `UploadDocumentoRequest` com metadados
- [ ] `AtualizarDocumentoRequest` com campos opcionais

### Repository
- [ ] Interface `IDocumentoRepository` criada
- [ ] Métodos `GetByIdAsync`, `ListAsync`, `AddAsync`, `UpdateAsync`, `CountChunksAsync` definidos
- [ ] Implementação EF Core em `CoreLedger.Infrastructure`

### File Storage
- [ ] Interface `IFileStorageService` criada
- [ ] `LocalFileStorageService` implementado
- [ ] Método `StoreAsync` salva arquivo com Guid único
- [ ] Método `ExtractTextAsync` com suporte para TXT/MD
- [ ] Placeholders para PDF/DOCX (log warning + string vazia)
- [ ] Método `DeleteAsync` implementado
- [ ] Base path configurável via `IConfiguration`

### Validações
- [ ] Validação de extensão de arquivo (`.pdf`, `.docx`, `.md`, `.txt`)
- [ ] Validação de arquivo obrigatório (null check + length > 0)
- [ ] Validação de tamanho máximo (20MB via `RequestSizeLimit`)

### Testes
- [ ] Unit tests para `UploadDocumentoCommandHandler`
- [ ] Unit tests para `ListarDocumentosQueryHandler`
- [ ] Unit tests para `LocalFileStorageService`
- [ ] Integration tests para todos os endpoints

### Infraestrutura
- [ ] Registro de `IFileStorageService` no DI container
- [ ] Registro de `IDocumentoRepository` no DI container
- [ ] Configuração `Storage:BasePath` em `appsettings.json`

### Documentação
- [ ] OpenAPI/Swagger documentado (sumários nos endpoints)
- [ ] Response types anotados (`ProducesResponseType`)
- [ ] Status codes documentados (200, 201, 204, 400, 404, 413)
