# Especificação de Feature: Assistente de Melhores Práticas

## Visão Geral

O **Assistente de Melhores Práticas** é uma feature integrada ao Wizard de Cadastro de Fundos que fornece dicas contextuais e recomendações de otimização durante o preenchimento do formulário. As dicas são baseadas em documentos de melhores práticas do mercado financeiro brasileiro, fornecidos e atualizados pela empresa.

**Importante:** Esta feature é exclusivamente consultiva e informativa. Não realiza validações de regras de negócio (já tratadas pelo sistema).

---

## Objetivos

| Objetivo | Descrição |
|----------|-----------|
| Orientação Proativa | Sugerir configurações otimizadas baseadas no contexto do fundo |
| Educação Contextual | Explicar impactos de cada decisão durante o preenchimento |
| Conhecimento Atualizado | Base de conhecimento facilmente atualizável pela empresa |
| Experiência Diferenciada | UX que agrega valor real ao processo de cadastro |

---

## Arquitetura de Alto Nível

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (Angular 21)                          │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     Wizard de Cadastro de Fundos                     │   │
│  │  ┌──────────────┐  ┌────────────────────────────────────────────┐   │   │
│  │  │   Formulário │  │         Painel de Dicas (Sidebar)          │   │   │
│  │  │   (Etapa N)  │  │  ┌──────────────────────────────────────┐  │   │   │
│  │  │              │  │  │  💡 Dicas Contextuais               │  │   │   │
│  │  │  [Campo 1]   │→ │  │  ────────────────────────────────   │  │   │   │
│  │  │  [Campo 2]   │  │  │  • Dica relacionada ao campo ativo  │  │   │   │
│  │  │  [Campo 3]   │  │  │  • Sugestão de otimização           │  │   │   │
│  │  │              │  │  │  • Referência de mercado            │  │   │   │
│  │  └──────────────┘  │  └──────────────────────────────────────┘  │   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                      │                                      │
│                                      ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      AssistenteService (Angular)                     │   │
│  │  • Debounce de requisições (500ms)                                   │   │
│  │  • Cache local de dicas por contexto                                 │   │
│  │  • Gerenciamento de estado do assistente                             │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       │ HTTP/WebSocket
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND (.NET 10)                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    AssistenteController (API)                        │   │
│  │  POST /api/v1/assistente/dicas                                       │   │
│  │  GET  /api/v1/assistente/dicas/etapa/{etapaId}                       │   │
│  │  POST /api/v1/assistente/feedback                                    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                      │                                      │
│                                      ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     AssistenteService (Domain)                       │   │
│  │  • Construção do contexto para o LLM                                 │   │
│  │  • Orquestração de chamadas RAG                                      │   │
│  │  • Cache de respostas (Redis)                                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                      │                                      │
│                                      ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        RAG Pipeline                                  │   │
│  │  ┌───────────────┐   ┌───────────────┐   ┌───────────────────────┐  │   │
│  │  │   Embedding   │ → │    Vector     │ → │   LLM Provider        │  │   │
│  │  │   Service     │   │    Search     │   │   (Claude/OpenAI)     │  │   │
│  │  └───────────────┘   └───────────────┘   └───────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                      │                                      │
│                                      ▼                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Base de Conhecimento                              │   │
│  │  ┌───────────────┐   ┌───────────────────────────────────────────┐  │   │
│  │  │  PostgreSQL   │   │  Vector Store (pgvector / Qdrant)         │  │   │
│  │  │  (Metadados)  │   │  (Embeddings dos documentos)              │  │   │
│  │  └───────────────┘   └───────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Fluxo de Dados Detalhado

### Sequência: Usuário preenche campo → Recebe dica

```
┌──────────┐     ┌───────────────┐     ┌──────────────┐     ┌─────────────┐
│  Usuário │     │   Frontend    │     │   Backend    │     │  LLM + RAG  │
└────┬─────┘     └───────┬───────┘     └──────┬───────┘     └──────┬──────┘
     │                   │                    │                    │
     │ 1. Preenche/altera│                    │                    │
     │    campo          │                    │                    │
     │──────────────────>│                    │                    │
     │                   │                    │                    │
     │                   │ 2. Debounce 500ms  │                    │
     │                   │    + Coleta contexto                    │
     │                   │ ─ ─ ─ ─ ─ ─ ─ ─ ─ >                     │
     │                   │                    │                    │
     │                   │ 3. POST /dicas     │                    │
     │                   │   {contexto}       │                    │
     │                   │───────────────────>│                    │
     │                   │                    │                    │
     │                   │                    │ 4. Verifica cache  │
     │                   │                    │    (Redis)         │
     │                   │                    │ ─ ─ ─ ─ ─ ─ ─ ─ ─ >│
     │                   │                    │                    │
     │                   │                    │ 5. Se cache miss:  │
     │                   │                    │    Busca vetorial  │
     │                   │                    │───────────────────>│
     │                   │                    │                    │
     │                   │                    │ 6. Retorna chunks  │
     │                   │                    │    relevantes      │
     │                   │                    │<───────────────────│
     │                   │                    │                    │
     │                   │                    │ 7. Monta prompt    │
     │                   │                    │    + Chama LLM     │
     │                   │                    │───────────────────>│
     │                   │                    │                    │
     │                   │                    │ 8. Resposta LLM    │
     │                   │                    │<───────────────────│
     │                   │                    │                    │
     │                   │ 9. Dicas formatadas│                    │
     │                   │<───────────────────│                    │
     │                   │                    │                    │
     │ 10. Exibe dicas   │                    │                    │
     │     no painel     │                    │                    │
     │<──────────────────│                    │                    │
     │                   │                    │                    │
```

---

## Componentes de UI (Frontend)

### 1. Painel de Dicas (Sidebar)

Componente lateral exibido durante o wizard, responsivo e não-intrusivo.

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Wizard de Cadastro - Etapa 5: Taxas                                       │
├────────────────────────────────────────┬───────────────────────────────────┤
│                                        │                                   │
│   Taxa de Administração                │  💡 ASSISTENTE DE MELHORES        │
│   ┌────────────────────────────────┐   │     PRÁTICAS                      │
│   │  [1.50] % a.a.                 │   │  ─────────────────────────────    │
│   └────────────────────────────────┘   │                                   │
│   ⓘ Base de cálculo: PL médio         │  📊 Referência de Mercado          │
│                                        │  ────────────────────────         │
│   Taxa de Performance                  │  Para fundos Multimercado         │
│   ┌────────────────────────────────┐   │  destinados a Investidores        │
│   │  [20.00] %                     │   │  Qualificados, a taxa de          │
│   └────────────────────────────────┘   │  administração média praticada    │
│                                        │  no mercado está entre            │
│   Benchmark ▼                          │  **1.5% e 2.0% a.a.**             │
│   ┌────────────────────────────────┐   │                                   │
│   │  CDI                        ▼  │   │  💡 Sugestão                      │
│   └────────────────────────────────┘   │  ────────────────────────         │
│                                        │  Considere implementar            │
│   ☑ High Water Mark                    │  **High Water Mark** para         │
│   ☐ Hurdle Rate                        │  taxa de performance. Esta        │
│                                        │  prática é bem vista pelo         │
│                                        │  mercado e oferece proteção       │
│                                        │  ao cotista.                      │
│                                        │                                   │
│                                        │  📚 Fonte: Código ANBIMA de       │
│                                        │  Melhores Práticas, Art. 15       │
│                                        │                                   │
│                                        │  ───────────────────────────────  │
│                                        │  👍 Útil   👎 Não útil   🔄 Mais  │
│                                        │                                   │
├────────────────────────────────────────┴───────────────────────────────────┤
│  [← Voltar]                                                   [Próximo →]  │
└────────────────────────────────────────────────────────────────────────────┘
```

### 2. Estados do Painel de Dicas

| Estado | Comportamento Visual |
|--------|---------------------|
| **Carregando** | Skeleton loader animado + "Buscando dicas..." |
| **Com dicas** | Cards de dicas com formatação rica (markdown) |
| **Sem dicas** | Mensagem neutra: "Nenhuma dica adicional para este contexto" |
| **Erro** | Toast discreto + retry automático |
| **Colapsado** | Botão flutuante para reabrir (mobile-first) |

### 3. Card de Dica Individual

```typescript
interface DicaCard {
  id: string;
  tipo: 'referencia' | 'sugestao' | 'alerta' | 'informacao';
  titulo: string;
  conteudo: string;           // Markdown suportado
  fonte?: {
    documento: string;
    secao?: string;
    dataAtualizacao: Date;
  };
  relevancia: number;         // 0-1, para ordenação
  camposRelacionados: string[]; // Campos do formulário
}
```

### 4. Componente Angular

```typescript
// assistente-dicas-panel.component.ts
@Component({
  selector: 'app-assistente-dicas-panel',
  templateUrl: './assistente-dicas-panel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssistenteDicasPanelComponent implements OnInit, OnDestroy {
  
  @Input() etapaAtual: number;
  @Input() contextoFormulario: WizardContexto;
  @Input() campoAtivo: string | null;
  
  dicas$: Observable<DicaCard[]>;
  carregando$: Observable<boolean>;
  painelExpandido = true;
  
  private destroy$ = new Subject<void>();
  
  constructor(
    private assistenteService: AssistenteService,
    private store: Store<AppState>
  ) {}
  
  ngOnInit(): void {
    // Reage a mudanças no contexto com debounce
    this.dicas$ = this.store.select(selectContextoWizard).pipe(
      debounceTime(500),
      distinctUntilChanged(this.contextoIgual),
      switchMap(contexto => this.assistenteService.obterDicas(contexto)),
      takeUntil(this.destroy$)
    );
  }
  
  enviarFeedback(dicaId: string, util: boolean): void {
    this.assistenteService.registrarFeedback(dicaId, util).subscribe();
  }
  
  solicitarMaisDicas(): void {
    this.assistenteService.obterMaisDicas(this.contextoFormulario).subscribe();
  }
}
```

---

## API Backend

### Endpoints

#### 1. Obter Dicas Contextuais

```yaml
POST /api/v1/assistente/dicas
Content-Type: application/json
Authorization: Bearer {token}

Request Body:
{
  "etapa": 5,
  "tipoFundo": "MULTIMERCADO",
  "classificacaoCvm": "MULTIMERCADO_LIVRE",
  "publicoAlvo": "QUALIFICADO",
  "contextoFormulario": {
    "taxaAdministracao": 1.50,
    "taxaPerformance": 20.00,
    "benchmark": "CDI",
    "highWaterMark": true,
    "hurdleRate": false
  },
  "campoAtivo": "taxaPerformance",
  "historicoInteracao": ["taxaAdministracao", "taxaPerformance"]
}

Response 200 OK:
{
  "dicas": [
    {
      "id": "dica-001",
      "tipo": "referencia",
      "titulo": "Referência de Mercado",
      "conteudo": "Para fundos Multimercado destinados a Investidores Qualificados...",
      "fonte": {
        "documento": "Código ANBIMA de Melhores Práticas",
        "secao": "Art. 15 - Taxas",
        "dataAtualizacao": "2025-12-01"
      },
      "relevancia": 0.95,
      "camposRelacionados": ["taxaAdministracao", "taxaPerformance"]
    },
    {
      "id": "dica-002",
      "tipo": "sugestao",
      "titulo": "High Water Mark",
      "conteudo": "Considere implementar **High Water Mark** para taxa de performance...",
      "fonte": {
        "documento": "Melhores Práticas Internas",
        "dataAtualizacao": "2026-01-15"
      },
      "relevancia": 0.88,
      "camposRelacionados": ["highWaterMark", "taxaPerformance"]
    }
  ],
  "cacheKey": "ctx-abc123",
  "temMaisDicas": true
}
```

#### 2. Obter Dicas por Etapa (Pre-fetch)

```yaml
GET /api/v1/assistente/dicas/etapa/{etapaId}?tipoFundo={tipo}&publicoAlvo={publico}
Authorization: Bearer {token}

Response 200 OK:
{
  "etapa": 5,
  "dicasGerais": [...],
  "dicasPorCampo": {
    "taxaAdministracao": [...],
    "taxaPerformance": [...],
    "benchmark": [...]
  }
}
```

#### 3. Registrar Feedback

```yaml
POST /api/v1/assistente/feedback
Content-Type: application/json
Authorization: Bearer {token}

Request Body:
{
  "dicaId": "dica-001",
  "util": true,
  "contexto": {
    "etapa": 5,
    "tipoFundo": "MULTIMERCADO",
    "campoAtivo": "taxaPerformance"
  }
}

Response 204 No Content
```

---

## Serviço de Domínio (Backend)

### AssistenteService

```csharp
public class AssistenteService : IAssistenteService
{
    private readonly IVectorSearchService _vectorSearch;
    private readonly ILlmProvider _llmProvider;
    private readonly IDistributedCache _cache;
    private readonly ILogger<AssistenteService> _logger;
    
    public async Task<DicasResponse> ObterDicasAsync(
        DicasRequest request, 
        CancellationToken ct = default)
    {
        // 1. Gerar chave de cache baseada no contexto
        var cacheKey = GerarCacheKey(request);
        
        // 2. Verificar cache
        var cached = await _cache.GetAsync<DicasResponse>(cacheKey, ct);
        if (cached != null) return cached;
        
        // 3. Construir query para busca vetorial
        var queryText = ConstruirQueryContextual(request);
        
        // 4. Buscar documentos relevantes (RAG)
        var chunks = await _vectorSearch.SearchAsync(
            query: queryText,
            topK: 5,
            filters: new VectorFilters
            {
                TipoFundo = request.TipoFundo,
                Etapas = new[] { request.Etapa }
            },
            ct);
        
        // 5. Construir prompt para LLM
        var prompt = ConstruirPromptDicas(request, chunks);
        
        // 6. Chamar LLM
        var llmResponse = await _llmProvider.CompleteAsync(prompt, ct);
        
        // 7. Parsear e estruturar resposta
        var dicas = ParsearDicasDoLlm(llmResponse, chunks);
        
        // 8. Cachear resultado (TTL: 1 hora)
        var response = new DicasResponse { Dicas = dicas, CacheKey = cacheKey };
        await _cache.SetAsync(cacheKey, response, TimeSpan.FromHours(1), ct);
        
        return response;
    }
    
    private string ConstruirPromptDicas(DicasRequest request, List<Chunk> chunks)
    {
        return $"""
            Você é um assistente especializado em fundos de investimento brasileiros.
            Sua tarefa é fornecer dicas práticas e relevantes para otimizar a configuração
            do fundo durante o cadastro.

            ## Contexto do Fundo
            - Tipo: {request.TipoFundo}
            - Classificação CVM: {request.ClassificacaoCvm}
            - Público Alvo: {request.PublicoAlvo}
            - Etapa atual: {request.Etapa} (Taxas)
            - Campo em foco: {request.CampoAtivo}

            ## Valores Preenchidos
            {JsonSerializer.Serialize(request.ContextoFormulario)}

            ## Base de Conhecimento (Melhores Práticas)
            {string.Join("\n\n", chunks.Select(c => $"[{c.Fonte}]\n{c.Texto}"))}

            ## Instruções
            1. Forneça 2-3 dicas relevantes para o contexto atual
            2. Cada dica deve ser prática e acionável
            3. Cite a fonte quando aplicável
            4. Use linguagem clara e profissional
            5. NÃO faça validações de regras - apenas sugestões de otimização
            6. Foque em melhores práticas do mercado brasileiro

            ## Formato de Resposta (JSON)
            {{
              "dicas": [
                {{
                  "tipo": "referencia|sugestao|informacao",
                  "titulo": "Título curto",
                  "conteudo": "Conteúdo em markdown",
                  "fonte": "Nome do documento, seção"
                }}
              ]
            }}
            """;
    }
}
```

---

## Base de Conhecimento

### Estrutura de Documentos

```
/documentos-melhores-praticas/
├── anbima/
│   ├── codigo-melhores-praticas-fundos.pdf
│   ├── guia-taxas-performance.pdf
│   └── manual-classificacao-fundos.pdf
├── cvm/
│   ├── resolucao-175-consolidada.pdf
│   └── orientacoes-praticas.pdf
├── internos/
│   ├── melhores-praticas-taxas.md
│   ├── configuracoes-recomendadas-fidc.md
│   └── checklist-lancamento-fundo.md
└── mercado/
    ├── benchmarks-taxas-2026.xlsx
    └── tendencias-estruturacao.pdf
```

### Pipeline de Ingestão

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  Upload de       │     │  Processamento   │     │  Armazenamento   │
│  Documento       │────>│  e Chunking      │────>│  Vetorial        │
│  (Admin UI)      │     │                  │     │                  │
└──────────────────┘     └──────────────────┘     └──────────────────┘
        │                        │                        │
        ▼                        ▼                        ▼
   • PDF, DOCX, MD          • Extração texto         • pgvector ou
   • Validação formato      • Split em chunks          Qdrant
   • Metadados              • Geração embeddings     • Metadados no
   • Versionamento          • Classificação            PostgreSQL
```

### Modelo de Metadados

```sql
CREATE TABLE documentos_conhecimento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(255) NOT NULL,
    tipo_documento VARCHAR(50) NOT NULL,  -- 'anbima', 'cvm', 'interno', 'mercado'
    versao INTEGER NOT NULL DEFAULT 1,
    data_publicacao DATE,
    data_upload TIMESTAMP NOT NULL DEFAULT NOW(),
    upload_por UUID REFERENCES usuarios(id),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    tags TEXT[],
    
    -- Metadados para filtragem RAG
    tipos_fundo TEXT[],           -- ['MULTIMERCADO', 'RENDA_FIXA', ...]
    etapas_wizard INTEGER[],      -- [1, 5, 6] - etapas relevantes
    campos_relacionados TEXT[],   -- ['taxaAdministracao', 'benchmark', ...]
    
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE chunks_documento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento_id UUID REFERENCES documentos_conhecimento(id),
    conteudo TEXT NOT NULL,
    posicao INTEGER NOT NULL,     -- Ordem no documento original
    embedding VECTOR(1536),       -- OpenAI ada-002 ou similar
    
    -- Metadados herdados do documento para filtragem eficiente
    tipos_fundo TEXT[],
    etapas_wizard INTEGER[],
    campos_relacionados TEXT[],
    
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chunks_embedding ON chunks_documento 
    USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

---

## Tela de Administração de Documentos

### Interface de Upload

```
┌────────────────────────────────────────────────────────────────────────────┐
│  📚 Base de Conhecimento - Melhores Práticas                    [+ Upload] │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  Filtros: [Tipo ▼] [Status ▼] [Buscar...]                                  │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ Documento                         │ Tipo    │ Versão │ Status │ Ações│  │
│  ├───────────────────────────────────┼─────────┼────────┼────────┼──────┤  │
│  │ 📄 Código ANBIMA Melhores Práticas│ ANBIMA  │ v3     │ ✅ Ativo│ ⚙️   │  │
│  │    Atualizado: 15/01/2026         │         │        │        │      │  │
│  ├───────────────────────────────────┼─────────┼────────┼────────┼──────┤  │
│  │ 📄 Guia de Taxas - Interno        │ Interno │ v2     │ ✅ Ativo│ ⚙️   │  │
│  │    Atualizado: 10/01/2026         │         │        │        │      │  │
│  ├───────────────────────────────────┼─────────┼────────┼────────┼──────┤  │
│  │ 📄 Benchmarks Mercado 2026        │ Mercado │ v1     │ ⏳ Proc.│ ⚙️   │  │
│  │    Upload: 18/01/2026             │         │        │        │      │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  Total: 15 documentos | 1.247 chunks indexados                             │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

### Modal de Upload

```
┌────────────────────────────────────────────────────────────────┐
│  Upload de Documento                                      [X]  │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                                                          │  │
│  │     📁 Arraste o arquivo aqui ou clique para upload      │  │
│  │                                                          │  │
│  │     Formatos aceitos: PDF, DOCX, MD, TXT                 │  │
│  │     Tamanho máximo: 20MB                                 │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  Nome do documento*                                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Guia de Configuração de Taxas                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  Tipo de documento*                                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Interno                                               ▼  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  Tipos de fundo aplicáveis                                     │
│  ☑ Multimercado  ☑ Renda Fixa  ☐ Ações  ☑ FIDC               │
│                                                                │
│  Etapas do wizard relacionadas                                 │
│  ☐ Identificação  ☐ Classificação  ☐ Características          │
│  ☐ Parâmetros Cota  ☑ Taxas  ☑ Prazos  ☐ Classes             │
│                                                                │
│  Tags (separadas por vírgula)                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ taxas, performance, administração, benchmark             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│                              [Cancelar]  [Processar e Indexar] │
└────────────────────────────────────────────────────────────────┘
```

---

## Considerações Técnicas

### Performance

| Aspecto | Estratégia |
|---------|------------|
| **Latência** | Cache em Redis (TTL 1h) + pre-fetch por etapa |
| **Debounce** | 500ms no frontend para evitar chamadas excessivas |
| **Streaming** | Suporte a SSE para respostas longas do LLM |
| **Rate Limiting** | 20 req/min por usuário para endpoint de dicas |

### Custos de LLM

| Estratégia | Descrição |
|------------|-----------|
| **Cache agressivo** | Contextos similares retornam resposta cacheada |
| **Prompt otimizado** | Prompts concisos, resposta em JSON estruturado |
| **Modelo adequado** | Claude Haiku para dicas simples, Sonnet para complexas |
| **Fallback local** | Dicas pré-definidas quando LLM indisponível |

### Qualidade

| Mecanismo | Descrição |
|-----------|-----------|
| **Feedback loop** | Usuários avaliam utilidade das dicas |
| **A/B testing** | Testar diferentes prompts e modelos |
| **Monitoramento** | Métricas de relevância e satisfação |
| **Curadoria** | Revisão periódica da base de conhecimento |

---

## Métricas de Sucesso

| Métrica | Meta | Medição |
|---------|------|---------|
| Tempo de resposta (p95) | < 2 segundos | Application Insights |
| Taxa de uso | > 60% dos cadastros | Analytics |
| Feedback positivo | > 70% "útil" | Banco de dados |
| Redução de erros | -20% em campos relacionados | Comparativo |
| Conclusão do wizard | +10% | Funnel analytics |

---

## Roadmap de Implementação

| Fase | Escopo | Sprint |
|------|--------|--------|
| **1. MVP** | Dicas pré-definidas por etapa (sem LLM) | Sprint 5 |
| **2. RAG Básico** | Integração LLM + base de conhecimento inicial | Sprint 6 |
| **3. Contextual** | Dicas baseadas em valores preenchidos | Sprint 7 |
| **4. Feedback** | Sistema de feedback e métricas | Sprint 8 |
| **5. Admin** | Interface de gestão de documentos | Sprint 9 |

---

## Referências

- Especificação do Módulo de Cadastro de Fundos v2.0
- Análise Estratégica Fund Accounting - Seção 5.5 (Automação e IA)
- Decisões Técnicas e Stack de Tecnologia v1.0

---

*Documento gerado em Janeiro/2026*  
*Feature: Assistente de Melhores Práticas - Versão 1.0*
