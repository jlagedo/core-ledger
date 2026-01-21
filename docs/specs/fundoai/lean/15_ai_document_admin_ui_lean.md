# Slice 15: Document Admin UI (Deferred - Phase 4)

## Requisitos Obrigatórios

| Requisito | Especificação |
|-----------|---------------|
| **Localização** | `apps/core-ledger-ui/src/app/features/admin/conhecimento/` |
| **Padrão Angular** | Standalone components, OnPush, `input()`, `output()`, `@if`/`@for` |
| **Estilo** | Bootstrap 5 + SCSS Modules |
| **API Client** | `DocumentosConhecimentoClient` de `@core-ledger/api-client` |
| **Testing** | Vitest seguindo `docs/testing/angular-ui-testing-directive.md` |
| **Skill** | Usar `/frontend-design` para implementação |
| **Dependências** | Slice 14 (Document Upload API) |

## Modelo de Dados

```typescript
// Interfaces from @core-ledger/api-client
interface DocumentoDto {
  id: string;
  nome: string;
  tipoDocumento: string;
  versao: string;
  ativo: boolean;
  tags: string[];
  dataUpload: string;
}

interface DocumentoListResponse {
  documentos: DocumentoDto[];
  total: number;
  totalChunks: number;
}

interface UploadDocumentoRequest {
  nome: string;
  tipoDocumento: string;
  dataPublicacao?: string;
  tags?: string[];
  tiposFundo?: string[];
  etapasWizard?: number[];
}

// Service method signatures
interface DocumentosService {
  listar(params: ListParams): Observable<DocumentoListResponse>;
  obterPorId(id: string): Observable<DocumentoDto>;
  upload(arquivo: File, dados: UploadDocumentoRequest): Observable<string>;
  atualizar(id: string, dados: Partial<UploadDocumentoRequest>): Observable<void>;
  desativar(id: string): Observable<void>;
}

interface ListParams {
  tipoDocumento?: string;
  ativo?: boolean;
  busca?: string;
  page?: number;
  pageSize?: number;
}
```

## Regras de Negócio

### Mapeamento de Tipos de Documento

| Tipo Documento | Badge Class | Cor |
|----------------|-------------|-----|
| `anbima` | `bg-info` | Azul claro |
| `cvm` | `bg-primary` | Azul primário |
| `interno` | `bg-success` | Verde |
| `mercado` | `bg-warning text-dark` | Amarelo |

### Mapeamento de Status

| Status | Badge | Classe CSS |
|--------|-------|------------|
| `ativo: true` | "Ativo" | `badge bg-success` |
| `ativo: false` | "Inativo" | `badge bg-secondary` |

### Tipos de Fundo Disponíveis

| Valor | Label |
|-------|-------|
| `MULTIMERCADO` | MULTIMERCADO |
| `RENDA_FIXA` | RENDA_FIXA |
| `ACOES` | ACOES |
| `CAMBIAL` | CAMBIAL |
| `FIDC` | FIDC |

### Etapas do Wizard

| ID | Label |
|----|-------|
| 1 | Identificação |
| 2 | Classificação |
| 3 | Características |
| 4 | Parâmetros Cota |
| 5 | Taxas |
| 6 | Prazos |
| 7 | Classes |
| 8 | Revisão |

### Validações de Upload

| Campo | Regra | Mensagem |
|-------|-------|----------|
| Arquivo | Obrigatório | "Preencha os campos obrigatórios" |
| Nome | Obrigatório | "Preencha os campos obrigatórios" |
| Tipo Documento | Obrigatório | "Preencha os campos obrigatórios" |
| Arquivo | Extensão válida | Aceita: PDF, DOCX, MD, TXT |
| Arquivo | Tamanho máximo | 20MB |

### Comportamentos de Filtro

| Filtro Alterado | Ação |
|-----------------|------|
| Tipo | Reset page para 1, recarregar lista |
| Status | Reset page para 1, recarregar lista |
| Busca | Reset page para 1, recarregar lista |
| Paginação | Manter filtros, recarregar lista |

## Estrutura Visual

### Página de Listagem

```
┌─────────────────────────────────────────────────────────┐
│ Header                                                  │
│ ┌──────────────────────────────────┐  ┌──────────────┐ │
│ │ Base de Conhecimento             │  │ [+] Upload   │ │
│ │ 2 documentos | 150 chunks        │  └──────────────┘ │
│ └──────────────────────────────────┘                    │
├─────────────────────────────────────────────────────────┤
│ Filtros (Card)                                          │
│ ┌──────────┬──────────┬─────────────────────────────┐  │
│ │ Tipo     │ Status   │ Buscar                      │  │
│ │ [Todos▾] │ [Ativos▾]│ [Nome do documento...     ] │  │
│ └──────────┴──────────┴─────────────────────────────┘  │
├─────────────────────────────────────────────────────────┤
│ Tabela (Card)                                           │
│ ┌───────────────────────────────────────────────────┐  │
│ │ Documento │ Tipo │ Versão │ Status │ Atualizado │ │  │
│ ├───────────────────────────────────────────────────┤  │
│ │ 📄 CVM 175│ [cvm]│ v1.0  │ [Ativo]│ 01/01/2026 │⚙│  │
│ │   taxas   │      │       │        │            │  │  │
│ │ 📄 Manual │[anbim│ v2.0  │ [Ativo]│ 10/01/2026 │⚙│  │
│ │   manual  │  a]  │       │        │            │  │  │
│ └───────────────────────────────────────────────────┘  │
│ Paginação (se total > pageSize)                         │
└─────────────────────────────────────────────────────────┘
```

### Modal de Upload

```
┌───────────────────────────────────────────────────┐
│ Upload de Documento                    [X]        │
├───────────────────────────────────────────────────┤
│ [Alerta de erro se houver]                        │
│                                                    │
│ ┌────────────────────────────────────────────┐   │
│ │         ☁                                   │   │
│ │    Arraste o arquivo aqui ou               │   │
│ │    clique para selecionar                  │   │
│ │    PDF, DOCX, MD, TXT - Máx 20MB          │   │
│ │    [input file oculto]                     │   │
│ └────────────────────────────────────────────┘   │
│                                                    │
│ Nome do documento *     [ CVM 175         ]       │
│ Tipo *                  [ interno ▾       ]       │
│                                                    │
│ Data de publicação      [ 2026-01-15      ]       │
│ Tags (vírgula)          [ taxas, benchmark]       │
│                                                    │
│ Tipos de fundo aplicáveis                         │
│ ☐ MULTIMERCADO  ☐ RENDA_FIXA  ☐ ACOES ...        │
│                                                    │
│ Etapas do wizard relacionadas                     │
│ ☐ 1-Identificação ☐ 2-Classificação ...          │
│                                                    │
├───────────────────────────────────────────────────┤
│               [Cancelar]  [Processar e Indexar]   │
└───────────────────────────────────────────────────┘
```

## Estilo Visual

### Página Principal
- Header: flexbox com título à esquerda e botão à direita
- Contadores de documentos e chunks em `text-muted` abaixo do título
- Filtros em card com body usando grid `row g-3`
- Tabela responsiva com hover em rows
- Badges com cores distintas por tipo (ver Mapeamento de Tipos)
- Ícones Bootstrap Icons: `bi-file-earmark-text`, `bi-upload`, `bi-pencil`, `bi-trash`

### Modal Upload
- Modal large (`modal-lg`)
- Drop zone: borda tracejada, background hover, centralizado
- Quando arquivo selecionado: mostrar ícone de check, nome e tamanho em MB
- Form fields em grid 2 colunas quando apropriado
- Checkboxes de tipos e etapas em flex wrap com gap
- Botão primário desabilitado se sem arquivo ou em upload
- Spinner no botão durante upload

### Estados Especiais
- Loading: spinner centralizado no card da tabela
- Empty state: mensagem centralizada na linha da tabela
- Error alert: `alert-danger` no topo do modal
- Disabled submit: botão opaco + cursor not-allowed

## Testes Requeridos

### DocumentosListComponent

**Estado Inicial e Renderização**
- Exibe header com título "Base de Conhecimento"
- Exibe contadores de documentos e chunks
- Exibe documentos em linhas da tabela
- Exibe badges de tipo com estilização correta
- Exibe badges de status ativo/inativo

**Filtros**
- Filtra por tipo ao alterar select
- Filtra por status ao alterar select
- Filtra por busca ao digitar no input
- Reset página para 1 ao alterar filtros

**Estados de Carregamento**
- Exibe spinner durante loading
- Exibe mensagem quando lista vazia
- Oculta tabela durante loading

**Interações**
- Abre modal ao clicar em botão Upload
- Exibe confirmação antes de desativar documento
- Chama serviço de desativação ao confirmar
- Recarrega lista após desativação

**Paginação**
- Muda página ao clicar em controle de paginação
- Mantém filtros ao mudar página

### DocumentoUploadModalComponent

**Renderização Inicial**
- Exibe modal com título correto
- Exibe zona de drag-and-drop com instruções
- Exibe todos os campos do formulário
- Exibe checkboxes de tipos de fundo
- Exibe checkboxes de etapas do wizard

**Seleção de Arquivo**
- Mostra nome do arquivo após seleção
- Mostra tamanho do arquivo em MB
- Auto-preenche nome do documento a partir do filename
- Atualiza UI após drag-and-drop

**Validação**
- Exibe erro ao submeter sem arquivo
- Exibe erro ao submeter sem nome
- Desabilita botão submit durante upload
- Desabilita botão submit sem arquivo

**Upload**
- Exibe spinner durante upload
- Parseia tags separadas por vírgula
- Envia tipos de fundo selecionados
- Envia etapas selecionadas
- Emite evento success após upload bem-sucedido
- Exibe erro após falha no upload

**Fechamento**
- Emite close ao clicar em cancelar
- Emite close ao clicar em backdrop
- Emite close ao clicar em X

## Referências

### Padrões do Projeto
- `/apps/core-ledger-ui/CLAUDE.md` - Convenções Angular
- `/docs/testing/angular-ui-testing-directive.md` - Guia de testes
- `/docs/design-system/` - Sistema de design CSS/SCSS
- `/apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/` - Exemplo de wizard com modais

### API Client
- `@core-ledger/api-client` - Usar `DocumentosConhecimentoClient`
- Gerado via NSwag conforme `docs/api-client-generation.md`

## Checklist de Validação

- [ ] Rota configurada em `conhecimento.routes.ts`
- [ ] Service criado com métodos listar, obterPorId, upload, atualizar, desativar
- [ ] Página de listagem renderiza tabela com documentos
- [ ] Filtros funcionam (tipo, status, busca)
- [ ] Paginação funciona quando total > pageSize
- [ ] Botão Upload abre modal
- [ ] Modal aceita drag-and-drop de arquivo
- [ ] Modal valida arquivo obrigatório
- [ ] Modal auto-preenche nome a partir do filename
- [ ] Modal exibe todos os campos de metadata
- [ ] Upload parseia tags corretamente (split por vírgula)
- [ ] Upload envia tipos de fundo selecionados
- [ ] Upload envia etapas do wizard selecionadas
- [ ] Modal exibe loading state durante upload
- [ ] Modal exibe erro em caso de falha
- [ ] Modal fecha e recarrega lista após sucesso
- [ ] Botão desativar exibe confirmação
- [ ] Desativar chama API e recarrega lista
- [ ] Badges de tipo usam cores corretas
- [ ] Badges de status mostram ativo/inativo
- [ ] Loading spinner exibido durante operações
- [ ] Empty state exibido quando sem documentos
- [ ] Design responsivo funciona em mobile
- [ ] Todos os testes unitários passam
- [ ] Componente usa OnPush change detection
- [ ] Componente usa `inject()` ao invés de constructor injection
- [ ] Componente usa `input()` e `output()` ao invés de decorators
- [ ] Template usa `@if`, `@for`, `@empty` ao invés de diretivas estruturais
