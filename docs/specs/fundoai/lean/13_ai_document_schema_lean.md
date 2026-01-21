# Slice 13: Document Schema (Deferred - Phase 4)

## 1. Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| Schema PostgreSQL | `assistente` namespace |
| Extensão Requerida | `pgvector` para vector similarity search |
| Framework ORM | Entity Framework Core com configurações explícitas |
| Dimensão de Embeddings | 1536 (OpenAI ada-002) |
| Naming Convention | snake_case para colunas, PascalCase para entidades .NET |
| Migration Tool | EF Core Migrations |
| Cascade Delete | Chunks devem ser deletados quando documento for removido |
| Workspace Path | `libs/core-ledger-dotnet` |

## 2. Modelo de Dados

### 2.1 Entidades Domain

```typescript
// DocumentoConhecimento
interface DocumentoConhecimento {
  id: UUID
  nome: string                    // max 255 chars
  tipoDocumento: string           // max 50 chars
  versao: number                  // default 1
  dataPublicacao?: Date
  dataUpload: DateTime
  uploadPorUsuarioId?: UUID
  ativo: boolean                  // default true
  tags: string[]
  tiposFundo: string[]
  etapasWizard: number[]
  camposRelacionados: string[]
  conteudoOriginal?: string
  createdAt: DateTime
  updatedAt: DateTime
  chunks: ChunkDocumento[]        // navigation
}

// ChunkDocumento
interface ChunkDocumento {
  id: UUID
  documentoId: UUID
  conteudo: string
  posicao: number
  embedding?: Vector              // vector(1536)
  tiposFundo: string[]
  etapasWizard: number[]
  camposRelacionados: string[]
  createdAt: DateTime
  documento: DocumentoConhecimento // navigation
}

// FeedbackDica
interface FeedbackDica {
  id: UUID
  dicaId: string                  // max 100 chars
  usuarioId?: UUID
  util: boolean
  etapa?: number
  tipoFundo?: string              // max 100 chars
  campoAtivo?: string             // max 100 chars
  createdAt: DateTime
}
```

## 3. Regras de Negócio

### 3.1 Tipos de Documento

| `tipo_documento` | Descrição |
|------------------|-----------|
| `anbima` | Documentação ANBIMA |
| `cvm` | Documentação CVM |
| `interno` | Documentação interna |
| `mercado` | Documentação de mercado |

### 3.2 Índices Requeridos

| Tabela | Coluna(s) | Tipo | Finalidade |
|--------|-----------|------|------------|
| `documentos_conhecimento` | `ativo` | B-tree | Filtro de documentos ativos |
| `documentos_conhecimento` | `tipo_documento` | B-tree | Busca por tipo |
| `documentos_conhecimento` | `tipos_fundo` | GIN | Array search |
| `documentos_conhecimento` | `etapas_wizard` | GIN | Array search |
| `chunks_documento` | `documento_id` | B-tree | FK lookup |
| `chunks_documento` | `tipos_fundo` | GIN | Array search |
| `chunks_documento` | `etapas_wizard` | GIN | Array search |
| `chunks_documento` | `embedding` | IVFFlat | Vector similarity (cosine, lists=100) |
| `feedback_dicas` | `dica_id` | B-tree | Busca de feedback |
| `feedback_dicas` | `created_at` | B-tree | Ordenação temporal |

### 3.3 Relacionamentos

| Entidade Pai | Entidade Filha | Tipo | OnDelete |
|--------------|----------------|------|----------|
| `DocumentoConhecimento` | `ChunkDocumento` | One-to-Many | Cascade |

### 3.4 Defaults e Constraints

| Campo | Default | Constraint |
|-------|---------|------------|
| `documentos_conhecimento.id` | `gen_random_uuid()` | PRIMARY KEY |
| `documentos_conhecimento.versao` | `1` | NOT NULL |
| `documentos_conhecimento.ativo` | `TRUE` | NOT NULL |
| `documentos_conhecimento.data_upload` | `NOW()` | NOT NULL |
| `documentos_conhecimento.created_at` | `NOW()` | NOT NULL |
| `documentos_conhecimento.updated_at` | `NOW()` | NOT NULL |
| `documentos_conhecimento.tags` | `'{}'` | - |
| `documentos_conhecimento.tipos_fundo` | `'{}'` | - |
| `documentos_conhecimento.etapas_wizard` | `'{}'` | - |
| `documentos_conhecimento.campos_relacionados` | `'{}'` | - |
| `chunks_documento.id` | `gen_random_uuid()` | PRIMARY KEY |
| `chunks_documento.created_at` | `NOW()` | NOT NULL |
| `feedback_dicas.id` | `gen_random_uuid()` | PRIMARY KEY |
| `feedback_dicas.created_at` | `NOW()` | NOT NULL |

## 4. Estrutura do Banco de Dados

```
assistente (schema)
├── documentos_conhecimento
│   ├── id (PK)
│   ├── nome
│   ├── tipo_documento → [anbima, cvm, interno, mercado]
│   ├── versao
│   ├── data_publicacao
│   ├── data_upload
│   ├── upload_por_usuario_id
│   ├── ativo
│   ├── tags[] (text[])
│   ├── tipos_fundo[] (text[])
│   ├── etapas_wizard[] (integer[])
│   ├── campos_relacionados[] (text[])
│   ├── conteudo_original (text)
│   ├── created_at
│   └── updated_at
│
├── chunks_documento
│   ├── id (PK)
│   ├── documento_id (FK) → documentos_conhecimento.id (ON DELETE CASCADE)
│   ├── conteudo (text)
│   ├── posicao (integer)
│   ├── embedding (vector(1536))
│   ├── tipos_fundo[] (text[])
│   ├── etapas_wizard[] (integer[])
│   ├── campos_relacionados[] (text[])
│   └── created_at
│
└── feedback_dicas
    ├── id (PK)
    ├── dica_id (varchar(100))
    ├── usuario_id (uuid)
    ├── util (boolean)
    ├── etapa (integer)
    ├── tipo_fundo (varchar(100))
    ├── campo_ativo (varchar(100))
    └── created_at
```

## 5. EF Core Configurações

### 5.1 Column Mappings Requeridos

| Propriedade C# | Coluna SQL | Tipo PostgreSQL |
|----------------|------------|-----------------|
| `Tags` | `tags` | `text[]` |
| `TiposFundo` | `tipos_fundo` | `text[]` |
| `EtapasWizard` | `etapas_wizard` | `integer[]` |
| `CamposRelacionados` | `campos_relacionados` | `text[]` |
| `Embedding` | `embedding` | `vector(1536)` |

### 5.2 DbContext Extensions Requeridas

| DbSet | Tipo |
|-------|------|
| `DocumentosConhecimento` | `DbSet<DocumentoConhecimento>` |
| `ChunksDocumento` | `DbSet<ChunkDocumento>` |
| `FeedbackDicas` | `DbSet<FeedbackDica>` |

| Extension | Configuração |
|-----------|--------------|
| PostgreSQL Extension | `modelBuilder.HasPostgresExtension("vector")` |

## 6. Testes Requeridos

### 6.1 Verificação de Schema (SQL)

- Verificar que tabelas existem no schema `assistente`
- Verificar que extensão `pgvector` está habilitada
- Verificar estrutura de colunas de `documentos_conhecimento`
- Verificar estrutura de colunas de `chunks_documento`
- Verificar estrutura de colunas de `feedback_dicas`
- Verificar que todos os índices foram criados
- Verificar que índice IVFFlat foi criado para embeddings

### 6.2 Testes de Integração EF Core

**Criar Documento:**
- Criar `DocumentoConhecimento` com factory method
- Persistir no banco
- Verificar que foi salvo com ID gerado

**Criar Chunk com Embedding:**
- Criar `DocumentoConhecimento` e persistir
- Criar `ChunkDocumento` associado ao documento
- Configurar embedding (zero vector de 1536 dimensões)
- Persistir chunk
- Verificar que embedding foi salvo corretamente

**Cascade Delete:**
- Criar documento com múltiplos chunks
- Deletar documento
- Verificar que chunks foram removidos automaticamente

**Criar Feedback:**
- Criar `FeedbackDica` com factory method
- Persistir no banco
- Verificar que foi salvo com campos corretos

### 6.3 Testes Manuais

- Executar migration e verificar sucesso
- Conectar ao banco com psql
- Inspecionar schema e tabelas
- Inserir documento de teste via SQL
- Inserir chunk de teste via SQL
- Verificar cascade delete manualmente

## 7. Referências

| Tipo | Caminho |
|------|---------|
| Domain Entities | `libs/core-ledger-dotnet/CoreLedger.Domain/Assistente/Entities/` |
| EF Configurations | `libs/core-ledger-dotnet/CoreLedger.Infrastructure/Persistence/Configurations/` |
| DbContext | `libs/core-ledger-dotnet/CoreLedger.Infrastructure/Persistence/CoreLedgerDbContext.cs` |
| Migration Command | `dotnet ef migrations add AddAssistenteSchema --project CoreLedger.Infrastructure --startup-project ../../apps/core-ledger-api` |
| Apply Migration | `dotnet ef database update --project CoreLedger.Infrastructure --startup-project ../../apps/core-ledger-api` |

## 8. Checklist de Validação

- [ ] Schema `assistente` criado no PostgreSQL
- [ ] Extensão `pgvector` habilitada no banco
- [ ] Tabela `documentos_conhecimento` criada com todas as colunas
- [ ] Tabela `chunks_documento` criada com coluna `vector(1536)`
- [ ] Tabela `feedback_dicas` criada
- [ ] Todos os índices B-tree criados
- [ ] Todos os índices GIN criados para arrays
- [ ] Índice IVFFlat criado para embeddings (cosine similarity, lists=100)
- [ ] Foreign key `chunks_documento.documento_id` criada com CASCADE
- [ ] Entidades Domain criadas com factory methods
- [ ] EF Core configurations criadas para todas as entidades
- [ ] Arrays PostgreSQL mapeados corretamente (`text[]`, `integer[]`)
- [ ] Tipo `vector(1536)` mapeado corretamente
- [ ] DbContext atualizado com DbSets e extensão pgvector
- [ ] Migration criada com sucesso
- [ ] Migration aplicada no banco de desenvolvimento
- [ ] Teste de integração: criar documento executa sem erros
- [ ] Teste de integração: criar chunk com embedding executa sem erros
- [ ] Teste de integração: cascade delete funciona corretamente
- [ ] Teste de integração: criar feedback executa sem erros
- [ ] Verificação SQL: todas as tabelas existem
- [ ] Verificação SQL: todos os índices existem
