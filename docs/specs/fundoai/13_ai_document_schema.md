# Slice 13: Document Schema (Deferred - Phase 4)

## Objective

Create the database schema for storing knowledge base documents and their chunks (for vector search).

## Scope

- PostgreSQL tables for documents and chunks
- EF Core entity configurations
- Migration creation
- pgvector extension setup (preparation)

## Technical Details

### Database Schema

```sql
-- Enable pgvector extension (run once)
CREATE EXTENSION IF NOT EXISTS vector;

-- Documents table
CREATE TABLE assistente.documentos_conhecimento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(255) NOT NULL,
    tipo_documento VARCHAR(50) NOT NULL,  -- 'anbima', 'cvm', 'interno', 'mercado'
    versao INTEGER NOT NULL DEFAULT 1,
    data_publicacao DATE,
    data_upload TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    upload_por_usuario_id UUID,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    tags TEXT[] DEFAULT '{}',
    tipos_fundo TEXT[] DEFAULT '{}',
    etapas_wizard INTEGER[] DEFAULT '{}',
    campos_relacionados TEXT[] DEFAULT '{}',
    conteudo_original TEXT,  -- Original document content (for reference)
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Document chunks table (for vector search)
CREATE TABLE assistente.chunks_documento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id UUID NOT NULL REFERENCES assistente.documentos_conhecimento(id) ON DELETE CASCADE,
    conteudo TEXT NOT NULL,
    posicao INTEGER NOT NULL,  -- Position in original document
    embedding VECTOR(1536),    -- OpenAI ada-002 dimensions
    tipos_fundo TEXT[] DEFAULT '{}',
    etapas_wizard INTEGER[] DEFAULT '{}',
    campos_relacionados TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Feedback table
CREATE TABLE assistente.feedback_dicas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dica_id VARCHAR(100) NOT NULL,
    usuario_id UUID,
    util BOOLEAN NOT NULL,
    etapa INTEGER,
    tipo_fundo VARCHAR(100),
    campo_ativo VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_documentos_ativo ON assistente.documentos_conhecimento(ativo);
CREATE INDEX idx_documentos_tipo ON assistente.documentos_conhecimento(tipo_documento);
CREATE INDEX idx_documentos_tipos_fundo ON assistente.documentos_conhecimento USING GIN(tipos_fundo);
CREATE INDEX idx_documentos_etapas ON assistente.documentos_conhecimento USING GIN(etapas_wizard);

CREATE INDEX idx_chunks_documento_id ON assistente.chunks_documento(documento_id);
CREATE INDEX idx_chunks_tipos_fundo ON assistente.chunks_documento USING GIN(tipos_fundo);
CREATE INDEX idx_chunks_etapas ON assistente.chunks_documento USING GIN(etapas_wizard);

-- Vector similarity search index (IVFFlat for approximate NN)
CREATE INDEX idx_chunks_embedding ON assistente.chunks_documento
    USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE INDEX idx_feedback_dica_id ON assistente.feedback_dicas(dica_id);
CREATE INDEX idx_feedback_created ON assistente.feedback_dicas(created_at);
```

### EF Core Entities

```csharp
// CoreLedger.Domain/Assistente/Entities/DocumentoConhecimento.cs (updated)
namespace CoreLedger.Domain.Assistente.Entities;

public class DocumentoConhecimento
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public string TipoDocumento { get; private set; } = string.Empty;
    public int Versao { get; private set; } = 1;
    public DateOnly? DataPublicacao { get; private set; }
    public DateTime DataUpload { get; private set; }
    public Guid? UploadPorUsuarioId { get; private set; }
    public bool Ativo { get; private set; } = true;
    public List<string> Tags { get; private set; } = new();
    public List<string> TiposFundo { get; private set; } = new();
    public List<int> EtapasWizard { get; private set; } = new();
    public List<string> CamposRelacionados { get; private set; } = new();
    public string? ConteudoOriginal { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    // Navigation
    public ICollection<ChunkDocumento> Chunks { get; private set; } = new List<ChunkDocumento>();

    private DocumentoConhecimento() { }

    // Factory and methods...
}
```

```csharp
// CoreLedger.Domain/Assistente/Entities/ChunkDocumento.cs
namespace CoreLedger.Domain.Assistente.Entities;

using Pgvector;

public class ChunkDocumento
{
    public Guid Id { get; private set; }
    public Guid DocumentoId { get; private set; }
    public string Conteudo { get; private set; } = string.Empty;
    public int Posicao { get; private set; }
    public Vector? Embedding { get; private set; }
    public List<string> TiposFundo { get; private set; } = new();
    public List<int> EtapasWizard { get; private set; } = new();
    public List<string> CamposRelacionados { get; private set; } = new();
    public DateTime CreatedAt { get; private set; }

    // Navigation
    public DocumentoConhecimento Documento { get; private set; } = null!;

    private ChunkDocumento() { }

    public static ChunkDocumento Create(
        Guid documentoId,
        string conteudo,
        int posicao,
        IEnumerable<string>? tiposFundo = null,
        IEnumerable<int>? etapasWizard = null,
        IEnumerable<string>? camposRelacionados = null)
    {
        return new ChunkDocumento
        {
            Id = Guid.NewGuid(),
            DocumentoId = documentoId,
            Conteudo = conteudo,
            Posicao = posicao,
            TiposFundo = tiposFundo?.ToList() ?? new List<string>(),
            EtapasWizard = etapasWizard?.ToList() ?? new List<int>(),
            CamposRelacionados = camposRelacionados?.ToList() ?? new List<string>(),
            CreatedAt = DateTime.UtcNow
        };
    }

    public void SetEmbedding(Vector embedding)
    {
        Embedding = embedding;
    }
}
```

```csharp
// CoreLedger.Domain/Assistente/Entities/FeedbackDica.cs
namespace CoreLedger.Domain.Assistente.Entities;

public class FeedbackDica
{
    public Guid Id { get; private set; }
    public string DicaId { get; private set; } = string.Empty;
    public Guid? UsuarioId { get; private set; }
    public bool Util { get; private set; }
    public int? Etapa { get; private set; }
    public string? TipoFundo { get; private set; }
    public string? CampoAtivo { get; private set; }
    public DateTime CreatedAt { get; private set; }

    private FeedbackDica() { }

    public static FeedbackDica Create(
        string dicaId,
        bool util,
        Guid? usuarioId = null,
        int? etapa = null,
        string? tipoFundo = null,
        string? campoAtivo = null)
    {
        return new FeedbackDica
        {
            Id = Guid.NewGuid(),
            DicaId = dicaId,
            Util = util,
            UsuarioId = usuarioId,
            Etapa = etapa,
            TipoFundo = tipoFundo,
            CampoAtivo = campoAtivo,
            CreatedAt = DateTime.UtcNow
        };
    }
}
```

### EF Core Configuration

```csharp
// CoreLedger.Infrastructure/Persistence/Configurations/DocumentoConhecimentoConfiguration.cs
namespace CoreLedger.Infrastructure.Persistence.Configurations;

using CoreLedger.Domain.Assistente.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class DocumentoConhecimentoConfiguration : IEntityTypeConfiguration<DocumentoConhecimento>
{
    public void Configure(EntityTypeBuilder<DocumentoConhecimento> builder)
    {
        builder.ToTable("documentos_conhecimento", "assistente");

        builder.HasKey(d => d.Id);

        builder.Property(d => d.Nome)
            .HasColumnName("nome")
            .HasMaxLength(255)
            .IsRequired();

        builder.Property(d => d.TipoDocumento)
            .HasColumnName("tipo_documento")
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(d => d.Versao)
            .HasColumnName("versao")
            .HasDefaultValue(1);

        builder.Property(d => d.DataPublicacao)
            .HasColumnName("data_publicacao");

        builder.Property(d => d.DataUpload)
            .HasColumnName("data_upload")
            .IsRequired();

        builder.Property(d => d.UploadPorUsuarioId)
            .HasColumnName("upload_por_usuario_id");

        builder.Property(d => d.Ativo)
            .HasColumnName("ativo")
            .HasDefaultValue(true);

        builder.Property(d => d.Tags)
            .HasColumnName("tags")
            .HasColumnType("text[]");

        builder.Property(d => d.TiposFundo)
            .HasColumnName("tipos_fundo")
            .HasColumnType("text[]");

        builder.Property(d => d.EtapasWizard)
            .HasColumnName("etapas_wizard")
            .HasColumnType("integer[]");

        builder.Property(d => d.CamposRelacionados)
            .HasColumnName("campos_relacionados")
            .HasColumnType("text[]");

        builder.Property(d => d.ConteudoOriginal)
            .HasColumnName("conteudo_original");

        builder.Property(d => d.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(d => d.UpdatedAt)
            .HasColumnName("updated_at");

        builder.HasMany(d => d.Chunks)
            .WithOne(c => c.Documento)
            .HasForeignKey(c => c.DocumentoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(d => d.Ativo);
        builder.HasIndex(d => d.TipoDocumento);
    }
}
```

```csharp
// CoreLedger.Infrastructure/Persistence/Configurations/ChunkDocumentoConfiguration.cs
namespace CoreLedger.Infrastructure.Persistence.Configurations;

using CoreLedger.Domain.Assistente.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class ChunkDocumentoConfiguration : IEntityTypeConfiguration<ChunkDocumento>
{
    public void Configure(EntityTypeBuilder<ChunkDocumento> builder)
    {
        builder.ToTable("chunks_documento", "assistente");

        builder.HasKey(c => c.Id);

        builder.Property(c => c.DocumentoId)
            .HasColumnName("documento_id")
            .IsRequired();

        builder.Property(c => c.Conteudo)
            .HasColumnName("conteudo")
            .IsRequired();

        builder.Property(c => c.Posicao)
            .HasColumnName("posicao")
            .IsRequired();

        builder.Property(c => c.Embedding)
            .HasColumnName("embedding")
            .HasColumnType("vector(1536)");

        builder.Property(c => c.TiposFundo)
            .HasColumnName("tipos_fundo")
            .HasColumnType("text[]");

        builder.Property(c => c.EtapasWizard)
            .HasColumnName("etapas_wizard")
            .HasColumnType("integer[]");

        builder.Property(c => c.CamposRelacionados)
            .HasColumnName("campos_relacionados")
            .HasColumnType("text[]");

        builder.Property(c => c.CreatedAt)
            .HasColumnName("created_at");

        builder.HasIndex(c => c.DocumentoId);
    }
}
```

### DbContext Update

```csharp
// Add to CoreLedgerDbContext
public DbSet<DocumentoConhecimento> DocumentosConhecimento => Set<DocumentoConhecimento>();
public DbSet<ChunkDocumento> ChunksDocumento => Set<ChunkDocumento>();
public DbSet<FeedbackDica> FeedbackDicas => Set<FeedbackDica>();

protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    // Enable pgvector
    modelBuilder.HasPostgresExtension("vector");

    // Apply configurations
    modelBuilder.ApplyConfiguration(new DocumentoConhecimentoConfiguration());
    modelBuilder.ApplyConfiguration(new ChunkDocumentoConfiguration());
    modelBuilder.ApplyConfiguration(new FeedbackDicaConfiguration());

    // ... other configurations
}
```

### Migration Command

```bash
# Generate migration
cd libs/core-ledger-dotnet
dotnet ef migrations add AddAssistenteSchema --project CoreLedger.Infrastructure --startup-project ../../apps/core-ledger-api

# Apply migration
dotnet ef database update --project CoreLedger.Infrastructure --startup-project ../../apps/core-ledger-api
```

## Acceptance Criteria

- [ ] Schema created with 'assistente' namespace
- [ ] documentos_conhecimento table created
- [ ] chunks_documento table created with vector column
- [ ] feedback_dicas table created
- [ ] EF Core entities match database schema
- [ ] EF Core configurations created
- [ ] pgvector extension enabled
- [ ] Proper indexes created (including vector index)
- [ ] Foreign key relationships established
- [ ] Migration created and applied

## Test Plan

### Database Verification

```sql
-- Verify tables exist
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'assistente';

-- Verify vector extension
SELECT * FROM pg_extension WHERE extname = 'vector';

-- Verify columns
\d assistente.documentos_conhecimento
\d assistente.chunks_documento

-- Verify indexes
SELECT indexname FROM pg_indexes
WHERE schemaname = 'assistente';
```

### Integration Tests

```csharp
public class AssistenteSchemaTests : IClassFixture<DatabaseFixture>
{
    private readonly CoreLedgerDbContext _context;

    public AssistenteSchemaTests(DatabaseFixture fixture)
    {
        _context = fixture.Context;
    }

    [Fact]
    public async Task CanCreateDocumento()
    {
        var doc = DocumentoConhecimento.Create("Test Doc", "interno");
        _context.DocumentosConhecimento.Add(doc);
        await _context.SaveChangesAsync();

        var saved = await _context.DocumentosConhecimento.FindAsync(doc.Id);
        Assert.NotNull(saved);
    }

    [Fact]
    public async Task CanCreateChunkWithEmbedding()
    {
        var doc = DocumentoConhecimento.Create("Test Doc", "interno");
        _context.DocumentosConhecimento.Add(doc);
        await _context.SaveChangesAsync();

        var chunk = ChunkDocumento.Create(doc.Id, "Test content", 0);
        chunk.SetEmbedding(new Vector(new float[1536])); // Zero vector for test

        _context.ChunksDocumento.Add(chunk);
        await _context.SaveChangesAsync();

        var saved = await _context.ChunksDocumento.FindAsync(chunk.Id);
        Assert.NotNull(saved?.Embedding);
    }
}
```

### Manual Testing

1. Run migration
2. Connect to database with psql
3. Verify schema and tables
4. Insert test document
5. Verify cascade delete works

## Dependencies

- Slice 07: Backend Models

## Notes

- pgvector must be installed on PostgreSQL server
- Vector dimension (1536) matches OpenAI ada-002 embedding size
- Adjust if using different embedding model

## Estimated Effort

Medium - Database schema and EF Core configuration
