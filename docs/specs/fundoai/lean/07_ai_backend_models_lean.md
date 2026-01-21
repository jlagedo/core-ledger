# Slice 07: Backend Models (Lean)

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| **Localização Domain** | `libs/core-ledger-dotnet/CoreLedger.Domain/Assistente/` |
| **Localização Application** | `libs/core-ledger-dotnet/CoreLedger.Application/Assistente/` |
| **Padrão de Design** | Domain-Driven Design (DDD) |
| **Entity Pattern** | Private setters, factory methods, validação no construtor |
| **Value Object Pattern** | Sealed record, factory method estático |
| **DTO Pattern** | C# record types com `required` e `init` |
| **Namespace Domain** | `CoreLedger.Domain.Assistente` |
| **Namespace Application** | `CoreLedger.Application.Assistente` |

## 2. Modelo de Dados

### 2.1 Enums

```csharp
// CoreLedger.Domain/Assistente/Enums/TipoDica.cs
public enum TipoDica
{
    Referencia,
    Sugestao,
    Alerta,
    Informacao
}
```

### 2.2 Value Objects

```csharp
// CoreLedger.Domain/Assistente/ValueObjects/FonteDica.cs
public sealed record FonteDica
{
    public string Documento { get; init; }
    public string? Secao { get; init; }
    public DateOnly? DataAtualizacao { get; init; }

    public static FonteDica Create(string documento, string? secao = null, DateOnly? dataAtualizacao = null)
}
```

### 2.3 Domain Entities

```csharp
// CoreLedger.Domain/Assistente/Entities/Dica.cs
public class Dica
{
    public string Id { get; private set; }
    public TipoDica Tipo { get; private set; }
    public string Titulo { get; private set; }
    public string Conteudo { get; private set; }
    public FonteDica? Fonte { get; private set; }
    public double Relevancia { get; private set; }

    public static Dica Create(string id, TipoDica tipo, string titulo, string conteudo, double relevancia, FonteDica? fonte = null)
}
```

```csharp
// CoreLedger.Domain/Assistente/Entities/DocumentoConhecimento.cs
public class DocumentoConhecimento
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; }
    public string TipoDocumento { get; private set; } // anbima, cvm, interno, mercado
    public int Versao { get; private set; }
    public DateOnly? DataPublicacao { get; private set; }
    public DateTime DataUpload { get; private set; }
    public Guid? UploadPorUsuarioId { get; private set; }
    public bool Ativo { get; private set; }
    public IReadOnlyList<string> Tags { get; private set; }
    public IReadOnlyList<string> TiposFundo { get; private set; }
    public IReadOnlyList<int> EtapasWizard { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    public static DocumentoConhecimento Create(string nome, string tipoDocumento, Guid? uploadPorUsuarioId = null, DateOnly? dataPublicacao = null)
    public void SetMetadados(IEnumerable<string>? tags, IEnumerable<string>? tiposFundo, IEnumerable<int>? etapasWizard)
    public void Desativar()
    public void IncrementarVersao()
}
```

### 2.4 Application DTOs

```csharp
// CoreLedger.Application/Assistente/DTOs/DicaDto.cs
public record DicaDto
{
    public required string Id { get; init; }
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public FonteDicaDto? Fonte { get; init; }
    public required double Relevancia { get; init; }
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
public record DicasRequest
{
    public required int Etapa { get; init; }
    public string? TipoFundo { get; init; }
    public string? ClassificacaoCvm { get; init; }
    public string? PublicoAlvo { get; init; }
    public Dictionary<string, object>? ContextoFormulario { get; init; }
    public IReadOnlyList<string>? HistoricoInteracao { get; init; }
}
```

```csharp
// CoreLedger.Application/Assistente/DTOs/DicasResponse.cs
public record DicasResponse
{
    public required IReadOnlyList<DicaDto> Dicas { get; init; }
    public string? CacheKey { get; init; }
    public bool TemMaisDicas { get; init; }
}
```

```csharp
// CoreLedger.Application/Assistente/DTOs/FeedbackRequest.cs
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
}
```

## 3. Regras de Negócio

### 3.1 Validações da Entidade `Dica`

| Campo | Regra | Mensagem de Erro |
|-------|-------|------------------|
| `Id` | Não pode ser vazio/null | "Id é obrigatório" |
| `Titulo` | Não pode ser vazio/null | "Título é obrigatório" |
| `Conteudo` | Não pode ser vazio/null | "Conteúdo é obrigatório" |
| `Relevancia` | Deve estar entre 0 e 1 (inclusive) | "Relevância deve estar entre 0 e 1" |

### 3.2 Validações do Value Object `FonteDica`

| Campo | Regra | Mensagem de Erro |
|-------|-------|------------------|
| `Documento` | Não pode ser vazio/null | "Documento é obrigatório" |

### 3.3 Tipos de Documento

| Valor | Descrição |
|-------|-----------|
| `anbima` | Documentos da ANBIMA |
| `cvm` | Documentos da CVM |
| `interno` | Documentos internos da empresa |
| `mercado` | Documentos gerais de mercado |

### 3.4 Mapeamento Domain → DTO

| Campo Domain | Campo DTO | Transformação |
|--------------|-----------|---------------|
| `Dica.Tipo` (enum) | `DicaDto.Tipo` (string) | `.ToString().ToLowerInvariant()` |
| `FonteDica.DataAtualizacao` (DateOnly?) | `FonteDicaDto.DataAtualizacao` (string?) | `.ToString("yyyy-MM-dd")` ou null |

### 3.5 Métodos de Comportamento

| Entidade | Método | Efeito |
|----------|--------|--------|
| `DocumentoConhecimento` | `Desativar()` | `Ativo = false`, atualiza `UpdatedAt` |
| `DocumentoConhecimento` | `IncrementarVersao()` | `Versao++`, atualiza `UpdatedAt` |
| `DocumentoConhecimento` | `SetMetadados(...)` | Substitui listas de tags/tipos/etapas, atualiza `UpdatedAt` |

## 4. Estrutura de Diretórios

```
libs/core-ledger-dotnet/
│
├── CoreLedger.Domain/
│   └── Assistente/
│       ├── Entities/
│       │   ├── Dica.cs
│       │   └── DocumentoConhecimento.cs
│       ├── Enums/
│       │   └── TipoDica.cs
│       └── ValueObjects/
│           └── FonteDica.cs
│
└── CoreLedger.Application/
    └── Assistente/
        ├── DTOs/
        │   ├── DicaDto.cs
        │   ├── DicasRequest.cs
        │   ├── DicasResponse.cs
        │   └── FeedbackRequest.cs
        └── Mappings/
            └── DicaMappingExtensions.cs
```

## 5. Testes Requeridos

### 5.1 Testes Unitários - `Dica`

**Criação válida:**
- Criar dica com todos os campos válidos retorna instância correta
- Propriedades são atribuídas corretamente

**Validações de criação:**
- Id vazio/null deve lançar `ArgumentException`
- Título vazio/null deve lançar `ArgumentException`
- Conteúdo vazio/null deve lançar `ArgumentException`
- Relevância < 0 deve lançar `ArgumentOutOfRangeException`
- Relevância > 1 deve lançar `ArgumentOutOfRangeException`
- Fonte opcional pode ser null

### 5.2 Testes Unitários - `FonteDica`

**Criação válida:**
- Criar fonte com documento retorna instância correta
- Seção e data são opcionais

**Validações de criação:**
- Documento vazio/null deve lançar `ArgumentException`

### 5.3 Testes Unitários - `DocumentoConhecimento`

**Criação:**
- Create gera novo `Guid` para `Id`
- `Ativo` é `true` por padrão
- `Versao` inicia em 1
- `CreatedAt` e `UpdatedAt` são preenchidos com `DateTime.UtcNow`

**Métodos:**
- `Desativar()` define `Ativo = false` e atualiza `UpdatedAt`
- `IncrementarVersao()` incrementa `Versao` e atualiza `UpdatedAt`
- `SetMetadados()` atualiza listas e `UpdatedAt`

### 5.4 Testes Unitários - Mapping

**Mapeamento `Dica` → `DicaDto`:**
- Enum `TipoDica` é convertido para string lowercase
- `DateOnly?` é convertido para string no formato `yyyy-MM-dd`
- `FonteDica` null resulta em `FonteDicaDto` null
- Lista de dicas é mapeada corretamente com `ToDtos()`

### 5.5 Testes Manuais

- Build da solution sem erros de compilação
- Todos os tipos acessíveis da camada Application
- Criar instância de cada DTO em teste manual
- Verificar que mapping extensions funcionam corretamente

## 6. Referências

| Tipo | Localização |
|------|-------------|
| **Padrão de Entity** | Outros arquivos em `CoreLedger.Domain/` |
| **Padrão de DTO** | Outros arquivos em `CoreLedger.Application/` |
| **Testes** | `libs/core-ledger-dotnet/CoreLedger.UnitTests/` |

## 7. Checklist de Validação

- [ ] Enum `TipoDica` criado em `Enums/TipoDica.cs`
- [ ] Value object `FonteDica` criado com factory method
- [ ] Validação de `Documento` não vazio em `FonteDica.Create()`
- [ ] Entity `Dica` criada com factory method `Create()`
- [ ] Validações de Id, Titulo, Conteudo não vazios em `Dica.Create()`
- [ ] Validação de Relevancia entre 0 e 1 em `Dica.Create()`
- [ ] Entity `DocumentoConhecimento` criada com factory method `Create()`
- [ ] Métodos `Desativar()`, `IncrementarVersao()`, `SetMetadados()` implementados
- [ ] Records `DicaDto`, `FonteDicaDto` criados com `required` e `init`
- [ ] Record `DicasRequest` criado com campos opcionais corretos
- [ ] Record `DicasResponse` criado
- [ ] Records `FeedbackRequest` e `FeedbackContextoDto` criados
- [ ] Extension method `ToDto()` implementado em `DicaMappingExtensions`
- [ ] Extension method `ToDtos()` implementado em `DicaMappingExtensions`
- [ ] Enum convertido para lowercase no mapping
- [ ] `DateOnly?` convertido para string ISO no mapping
- [ ] Testes unitários criados para `Dica` em `CoreLedger.UnitTests/Domain/Assistente/DicaTests.cs`
- [ ] Testes unitários criados para `FonteDica` em `CoreLedger.UnitTests/Domain/Assistente/FonteDicaTests.cs`
- [ ] Testes unitários criados para `DocumentoConhecimento` em `CoreLedger.UnitTests/Domain/Assistente/DocumentoConhecimentoTests.cs`
- [ ] Build da solution sem erros
- [ ] Todos os tipos acessíveis da camada Application
