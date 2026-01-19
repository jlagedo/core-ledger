# Slice 07: Backend Models

## Objective

Create .NET domain models, DTOs, and value objects for the Best Practices Assistant feature in the backend.

## Scope

- Domain entities for tips and documents
- Request/Response DTOs
- Enums for tip types
- Value objects where appropriate

## Technical Details

### File Locations

```
libs/core-ledger-dotnet/
├── CoreLedger.Domain/
│   └── Assistente/
│       ├── Entities/
│       │   ├── Dica.cs
│       │   └── DocumentoConhecimento.cs
│       ├── Enums/
│       │   └── TipoDica.cs
│       └── ValueObjects/
│           └── FonteDica.cs
└── CoreLedger.Application/
    └── Assistente/
        └── DTOs/
            ├── DicaDto.cs
            ├── DicasRequest.cs
            ├── DicasResponse.cs
            └── FeedbackRequest.cs
```

### Domain Enums

```csharp
// CoreLedger.Domain/Assistente/Enums/TipoDica.cs
namespace CoreLedger.Domain.Assistente.Enums;

public enum TipoDica
{
    Referencia,
    Sugestao,
    Alerta,
    Informacao
}
```

### Value Objects

```csharp
// CoreLedger.Domain/Assistente/ValueObjects/FonteDica.cs
namespace CoreLedger.Domain.Assistente.ValueObjects;

public sealed record FonteDica
{
    public string Documento { get; init; } = string.Empty;
    public string? Secao { get; init; }
    public DateOnly? DataAtualizacao { get; init; }

    private FonteDica() { }

    public static FonteDica Create(string documento, string? secao = null, DateOnly? dataAtualizacao = null)
    {
        if (string.IsNullOrWhiteSpace(documento))
            throw new ArgumentException("Documento é obrigatório", nameof(documento));

        return new FonteDica
        {
            Documento = documento,
            Secao = secao,
            DataAtualizacao = dataAtualizacao
        };
    }
}
```

### Domain Entities

```csharp
// CoreLedger.Domain/Assistente/Entities/Dica.cs
namespace CoreLedger.Domain.Assistente.Entities;

using CoreLedger.Domain.Assistente.Enums;
using CoreLedger.Domain.Assistente.ValueObjects;

public class Dica
{
    public string Id { get; private set; } = string.Empty;
    public TipoDica Tipo { get; private set; }
    public string Titulo { get; private set; } = string.Empty;
    public string Conteudo { get; private set; } = string.Empty;
    public FonteDica? Fonte { get; private set; }
    public double Relevancia { get; private set; }
    public IReadOnlyList<string> CamposRelacionados { get; private set; } = Array.Empty<string>();

    private Dica() { } // EF Core

    public static Dica Create(
        string id,
        TipoDica tipo,
        string titulo,
        string conteudo,
        double relevancia,
        IEnumerable<string>? camposRelacionados = null,
        FonteDica? fonte = null)
    {
        if (string.IsNullOrWhiteSpace(id))
            throw new ArgumentException("Id é obrigatório", nameof(id));
        if (string.IsNullOrWhiteSpace(titulo))
            throw new ArgumentException("Título é obrigatório", nameof(titulo));
        if (string.IsNullOrWhiteSpace(conteudo))
            throw new ArgumentException("Conteúdo é obrigatório", nameof(conteudo));
        if (relevancia < 0 || relevancia > 1)
            throw new ArgumentOutOfRangeException(nameof(relevancia), "Relevância deve estar entre 0 e 1");

        return new Dica
        {
            Id = id,
            Tipo = tipo,
            Titulo = titulo,
            Conteudo = conteudo,
            Relevancia = relevancia,
            CamposRelacionados = camposRelacionados?.ToList() ?? new List<string>(),
            Fonte = fonte
        };
    }
}
```

```csharp
// CoreLedger.Domain/Assistente/Entities/DocumentoConhecimento.cs
namespace CoreLedger.Domain.Assistente.Entities;

public class DocumentoConhecimento
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public string TipoDocumento { get; private set; } = string.Empty; // anbima, cvm, interno, mercado
    public int Versao { get; private set; } = 1;
    public DateOnly? DataPublicacao { get; private set; }
    public DateTime DataUpload { get; private set; }
    public Guid? UploadPorUsuarioId { get; private set; }
    public bool Ativo { get; private set; } = true;
    public IReadOnlyList<string> Tags { get; private set; } = Array.Empty<string>();
    public IReadOnlyList<string> TiposFundo { get; private set; } = Array.Empty<string>();
    public IReadOnlyList<int> EtapasWizard { get; private set; } = Array.Empty<int>();
    public IReadOnlyList<string> CamposRelacionados { get; private set; } = Array.Empty<string>();
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private DocumentoConhecimento() { } // EF Core

    public static DocumentoConhecimento Create(
        string nome,
        string tipoDocumento,
        Guid? uploadPorUsuarioId = null,
        DateOnly? dataPublicacao = null)
    {
        return new DocumentoConhecimento
        {
            Id = Guid.NewGuid(),
            Nome = nome,
            TipoDocumento = tipoDocumento,
            DataPublicacao = dataPublicacao,
            DataUpload = DateTime.UtcNow,
            UploadPorUsuarioId = uploadPorUsuarioId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    public void SetMetadados(
        IEnumerable<string>? tags = null,
        IEnumerable<string>? tiposFundo = null,
        IEnumerable<int>? etapasWizard = null,
        IEnumerable<string>? camposRelacionados = null)
    {
        Tags = tags?.ToList() ?? new List<string>();
        TiposFundo = tiposFundo?.ToList() ?? new List<string>();
        EtapasWizard = etapasWizard?.ToList() ?? new List<int>();
        CamposRelacionados = camposRelacionados?.ToList() ?? new List<string>();
        UpdatedAt = DateTime.UtcNow;
    }

    public void Desativar()
    {
        Ativo = false;
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementarVersao()
    {
        Versao++;
        UpdatedAt = DateTime.UtcNow;
    }
}
```

### Application DTOs

```csharp
// CoreLedger.Application/Assistente/DTOs/DicaDto.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record DicaDto
{
    public required string Id { get; init; }
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public FonteDicaDto? Fonte { get; init; }
    public required double Relevancia { get; init; }
    public required IReadOnlyList<string> CamposRelacionados { get; init; }
}

public record FonteDicaDto
{
    public required string Documento { get; init; }
    public string? Secao { get; init; }
    public string? DataAtualizacao { get; init; }
}
```

```csharp
// CoreLedger.Application/Assistente/DTOs/DicasRequest.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record DicasRequest
{
    public required int Etapa { get; init; }
    public string? TipoFundo { get; init; }
    public string? ClassificacaoCvm { get; init; }
    public string? PublicoAlvo { get; init; }
    public Dictionary<string, object>? ContextoFormulario { get; init; }
    public string? CampoAtivo { get; init; }
    public IReadOnlyList<string>? HistoricoInteracao { get; init; }
}
```

```csharp
// CoreLedger.Application/Assistente/DTOs/DicasResponse.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record DicasResponse
{
    public required IReadOnlyList<DicaDto> Dicas { get; init; }
    public string? CacheKey { get; init; }
    public bool TemMaisDicas { get; init; }
}
```

```csharp
// CoreLedger.Application/Assistente/DTOs/FeedbackRequest.cs
namespace CoreLedger.Application.Assistente.DTOs;

public record FeedbackRequest
{
    public required string DicaId { get; init; }
    public required bool Util { get; init; }
    public FeedbackContextoDto? Contexto { get; init; }
}

public record FeedbackContextoDto
{
    public int? Etapa { get; init; }
    public string? TipoFundo { get; init; }
    public string? CampoAtivo { get; init; }
}
```

### Mapping Extension

```csharp
// CoreLedger.Application/Assistente/Mappings/DicaMappingExtensions.cs
namespace CoreLedger.Application.Assistente.Mappings;

using CoreLedger.Domain.Assistente.Entities;
using CoreLedger.Application.Assistente.DTOs;

public static class DicaMappingExtensions
{
    public static DicaDto ToDto(this Dica dica)
    {
        return new DicaDto
        {
            Id = dica.Id,
            Tipo = dica.Tipo.ToString().ToLowerInvariant(),
            Titulo = dica.Titulo,
            Conteudo = dica.Conteudo,
            Relevancia = dica.Relevancia,
            CamposRelacionados = dica.CamposRelacionados,
            Fonte = dica.Fonte is not null
                ? new FonteDicaDto
                {
                    Documento = dica.Fonte.Documento,
                    Secao = dica.Fonte.Secao,
                    DataAtualizacao = dica.Fonte.DataAtualizacao?.ToString("yyyy-MM-dd")
                }
                : null
        };
    }

    public static IReadOnlyList<DicaDto> ToDtos(this IEnumerable<Dica> dicas)
    {
        return dicas.Select(d => d.ToDto()).ToList();
    }
}
```

## Acceptance Criteria

- [ ] TipoDica enum created with all types
- [ ] FonteDica value object created with factory method
- [ ] Dica entity created with validation
- [ ] DocumentoConhecimento entity created
- [ ] DicaDto and FonteDicaDto records created
- [ ] DicasRequest record created
- [ ] DicasResponse record created
- [ ] FeedbackRequest record created
- [ ] Mapping extensions created
- [ ] All models follow domain-driven design patterns
- [ ] Validation in domain entities

## Test Plan

### Unit Tests

```csharp
// CoreLedger.UnitTests/Domain/Assistente/DicaTests.cs
public class DicaTests
{
    [Fact]
    public void Create_WithValidData_ShouldCreateDica()
    {
        // Arrange & Act
        var dica = Dica.Create(
            "test-001",
            TipoDica.Sugestao,
            "Test Title",
            "Test content",
            0.85,
            new[] { "campo1", "campo2" });

        // Assert
        Assert.Equal("test-001", dica.Id);
        Assert.Equal(TipoDica.Sugestao, dica.Tipo);
        Assert.Equal(0.85, dica.Relevancia);
        Assert.Equal(2, dica.CamposRelacionados.Count);
    }

    [Fact]
    public void Create_WithEmptyId_ShouldThrow()
    {
        Assert.Throws<ArgumentException>(() =>
            Dica.Create("", TipoDica.Informacao, "Title", "Content", 0.5));
    }

    [Fact]
    public void Create_WithInvalidRelevancia_ShouldThrow()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            Dica.Create("id", TipoDica.Informacao, "Title", "Content", 1.5));
    }
}

public class FonteDicaTests
{
    [Fact]
    public void Create_WithValidData_ShouldCreateFonte()
    {
        var fonte = FonteDica.Create("ANBIMA", "Art. 15", new DateOnly(2026, 1, 1));

        Assert.Equal("ANBIMA", fonte.Documento);
        Assert.Equal("Art. 15", fonte.Secao);
    }

    [Fact]
    public void Create_WithEmptyDocumento_ShouldThrow()
    {
        Assert.Throws<ArgumentException>(() =>
            FonteDica.Create(""));
    }
}

public class DocumentoConhecimentoTests
{
    [Fact]
    public void Create_ShouldGenerateId()
    {
        var doc = DocumentoConhecimento.Create("Test Doc", "interno");

        Assert.NotEqual(Guid.Empty, doc.Id);
        Assert.Equal("Test Doc", doc.Nome);
        Assert.True(doc.Ativo);
    }

    [Fact]
    public void Desativar_ShouldSetAtivoFalse()
    {
        var doc = DocumentoConhecimento.Create("Test", "interno");
        doc.Desativar();

        Assert.False(doc.Ativo);
    }
}
```

### Manual Testing

1. Build solution - verify no compilation errors
2. Verify all types are accessible from Application layer
3. Create instance of each DTO in test
4. Verify mapping extension works correctly

## Dependencies

- None (first backend slice)

## Estimated Effort

Small-Medium - Creating domain models and DTOs
