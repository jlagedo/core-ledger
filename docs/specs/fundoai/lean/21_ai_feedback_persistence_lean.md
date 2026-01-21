# Slice 21: Feedback Persistence (Lean)

## 1. Requisitos Obrigatórios

| Requisito | Descrição |
|-----------|-----------|
| **Fase** | Phase 6 (Deferred) |
| **Backend** | .NET 10, Clean Architecture |
| **Repositório** | EF Core com PostgreSQL |
| **Autorização** | Admin role para endpoints analíticos |
| **Formato Export** | CSV com UTF-8 BOM |
| **Dependências** | Slice 06 (Feedback UI), Slice 08 (Backend Controller) |

## 2. Modelo de Dados

### Interface do Repositório

```csharp
public interface IFeedbackRepository
{
    Task AddAsync(FeedbackDica feedback, CancellationToken ct = default);
    Task<FeedbackStats> GetStatsAsync(DateRange? range = null, CancellationToken ct = default);
    Task<IReadOnlyList<FeedbackDica>> GetRecentAsync(int count = 100, CancellationToken ct = default);
    Task<IReadOnlyList<DicaFeedbackSummary>> GetDicaSummariesAsync(CancellationToken ct = default);
}
```

### Records de Estatísticas

```csharp
public record FeedbackStats(
    int TotalFeedback,
    int PositiveFeedback,
    int NegativeFeedback,
    double PositiveRate,
    Dictionary<int, FeedbackByEtapa> ByEtapa);

public record FeedbackByEtapa(int Etapa, int Positive, int Negative);

public record DicaFeedbackSummary(
    string DicaId,
    int PositiveCount,
    int NegativeCount,
    double Score);

public record DateRange(DateTime Start, DateTime End);
```

### Entidade (já criada em Slice 10)

```csharp
// Referência: tabela FeedbackDicas
// Campos: Id, DicaId, Util, UserId, Etapa, TipoFundo, CampoAtivo, CreatedAt
```

## 3. Regras de Negócio

### Cálculos de Estatísticas

| Métrica | Cálculo |
|---------|---------|
| `PositiveRate` | `PositiveFeedback / TotalFeedback` (0 se total = 0) |
| `Score` (por dica) | `PositiveCount / (PositiveCount + NegativeCount)` |
| `ByEtapa` | Agrupamento por `Etapa` com contagem `Util = true/false` |

### Endpoints API

| Método | Rota | Role | Parâmetros | Retorno |
|--------|------|------|------------|---------|
| GET | `/api/v1/assistente/feedback/stats` | Admin | `startDate?`, `endDate?` | `FeedbackStats` |
| GET | `/api/v1/assistente/feedback/dicas` | Admin | - | `DicaFeedbackSummary[]` |
| GET | `/api/v1/assistente/feedback/export` | Admin | `startDate?`, `endDate?` | CSV file |

### Formato CSV de Export

```csv
DicaId,Util,Etapa,TipoFundo,CampoAtivo,CreatedAt
```

### Regras de Query

| Método | Filtro/Ordenação | Limite |
|--------|------------------|--------|
| `GetStatsAsync` | Filtro por `DateRange` (opcional) | - |
| `GetRecentAsync` | `ORDER BY CreatedAt DESC` | Padrão: 100, máx: 10000 |
| `GetDicaSummariesAsync` | `ORDER BY (PositiveCount + NegativeCount) DESC` | Top 50 |

## 4. Estrutura Visual (Admin Dashboard)

```
┌─────────────────────────────────────────────────────────────┐
│ Feedback do Assistente              [Exportar CSV]          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐ │
│  │   Total    │ │    Útil    │ │  Não útil  │ │   Taxa   │ │
│  │    123     │ │     98     │ │     25     │ │   79.7%  │ │
│  └────────────┘ └────────────┘ └────────────┘ └──────────┘ │
│                                                              │
│  ┌──────────────┐  ┌─────────────────────────────────────┐ │
│  │ Distribuição │  │   Feedback por Etapa                 │ │
│  │              │  │                                       │ │
│  │  (Pie Chart) │  │   (Bar Chart: Útil/Não útil)        │ │
│  │              │  │                                       │ │
│  └──────────────┘  └─────────────────────────────────────┘ │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Dicas mais Avaliadas                                  │   │
│  ├──────────┬──────────┬───────────┬───────────────────┤   │
│  │ Dica ID  │ Positivo │ Negativo  │ Score             │   │
│  ├──────────┼──────────┼───────────┼───────────────────┤   │
│  │ dica-001 │    45    │     5     │ ███████████ 90%   │   │
│  │ dica-002 │    30    │    15     │ ██████ 67%        │   │
│  └──────────┴──────────┴───────────┴───────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Componentes do Dashboard

| Elemento | Biblioteca | Configuração |
|----------|-----------|--------------|
| Pie Chart | `ng2-charts` | Labels: ['Útil', 'Não útil'], Colors: ['#28a745', '#dc3545'] |
| Bar Chart | `ng2-charts` | Datasets: [{label: 'Útil'}, {label: 'Não útil'}] |
| Summary Cards | Bootstrap 5 | Card com `text-center`, `display-6` |
| Progress Bar | Bootstrap 5 | `bg-success`, width = `score * 100%` |

## 5. Estilo Visual

### Cards de Resumo
- 4 colunas em desktop (`.col-md-3`)
- Card centralizado com número grande (`display-6`)
- Cores semânticas: success (verde), danger (vermelho)

### Tabela de Dicas
- Responsiva (`.table-responsive`)
- Código monospace para `DicaId` (`<code>`)
- Progress bar com score percentual
- Top 50 dicas ordenadas por volume total

### Cores do Tema

| Classe | Cor | Uso |
|--------|-----|-----|
| `.text-success` / `.bg-success` | `#28a745` | Feedback positivo |
| `.text-danger` / `.bg-danger` | `#dc3545` | Feedback negativo |

## 6. Testes Requeridos

### Unit Tests (Repository)

**Cálculos de Estatísticas**
- [ ] `GetStatsAsync` calcula `TotalFeedback` corretamente
- [ ] `GetStatsAsync` calcula `PositiveFeedback` e `NegativeFeedback` corretamente
- [ ] `GetStatsAsync` calcula `PositiveRate` (0 quando total = 0)
- [ ] `GetStatsAsync` agrupa por `Etapa` corretamente
- [ ] `GetStatsAsync` filtra por `DateRange` quando fornecido

**Agrupamento de Dicas**
- [ ] `GetDicaSummariesAsync` agrupa por `DicaId`
- [ ] `GetDicaSummariesAsync` calcula `Score` corretamente
- [ ] `GetDicaSummariesAsync` ordena por volume total (descendente)
- [ ] `GetDicaSummariesAsync` limita a 50 resultados

**Queries Recentes**
- [ ] `GetRecentAsync` ordena por `CreatedAt` descendente
- [ ] `GetRecentAsync` respeita limite de `count`

### Integration Tests (API)

**Persistência de Feedback**
- [ ] POST feedback armazena em banco
- [ ] GET stats reflete feedback armazenado
- [ ] Stats incrementam após novo feedback

**Autorização**
- [ ] Endpoints `/feedback/*` requerem role Admin
- [ ] Não-admin recebe 403 Forbidden

**Export CSV**
- [ ] GET `/feedback/export` retorna `Content-Type: text/csv`
- [ ] CSV contém header correto
- [ ] CSV contém registros com formato correto
- [ ] CSV usa encoding UTF-8

### E2E Tests (Dashboard)

**Carregamento de Dados**
- [ ] Dashboard carrega stats na inicialização
- [ ] Dashboard exibe 4 cards de resumo
- [ ] Dashboard renderiza gráficos (pie e bar)
- [ ] Dashboard exibe tabela de top dicas

**Interações**
- [ ] Botão "Exportar CSV" abre nova janela com download
- [ ] Gráficos atualizam ao trocar período (futuro)

**Estados**
- [ ] Loading state exibe spinner
- [ ] Empty state quando sem dados
- [ ] Error state quando falha API

## 7. Referências

### Padrões do Projeto
- **Repository Pattern**: `libs/core-ledger-dotnet/CoreLedger.Infrastructure/Repositories/`
- **EF Core Queries**: Exemplos em outros repositórios
- **Admin Dashboard**: Estrutura similar a outros dashboards do sistema
- **CSV Export**: Usar `StringBuilder` com `Encoding.UTF8.GetBytes()`

### Dependências Externas
- `ng2-charts` para gráficos no Angular
- Bootstrap 5 para layout e componentes

## 8. Checklist de Validação

### Backend (.NET)
- [ ] `IFeedbackRepository` interface criada em `Application/Assistente/Interfaces/`
- [ ] `FeedbackRepository` implementada em `Infrastructure/Repositories/`
- [ ] Records de estatísticas (`FeedbackStats`, `FeedbackByEtapa`, `DicaFeedbackSummary`) criados
- [ ] Repositório registrado no DI container
- [ ] Método `RegistrarFeedbackAsync` atualizado no Assistente Service
- [ ] Endpoint `GET /feedback/stats` criado (Admin only)
- [ ] Endpoint `GET /feedback/dicas` criado (Admin only)
- [ ] Endpoint `GET /feedback/export` criado (Admin only)
- [ ] CSV exporta com headers corretos
- [ ] Queries filtram por `DateRange` quando fornecido

### Frontend (Angular)
- [ ] Componente `FeedbackDashboardComponent` criado
- [ ] Componente usa signals para estado reativo
- [ ] Charts data calculados com `computed()`
- [ ] `ng2-charts` configurado no componente
- [ ] 4 summary cards exibem métricas
- [ ] Pie chart exibe distribuição Útil/Não útil
- [ ] Bar chart exibe feedback por etapa
- [ ] Tabela exibe top 50 dicas
- [ ] Progress bar mostra score percentual
- [ ] Botão export abre CSV em nova janela
- [ ] Loading state com spinner
- [ ] OnPush change detection

### Testes
- [ ] Unit tests do repository cobrem todos os métodos
- [ ] Integration tests validam endpoints API
- [ ] E2E tests validam dashboard completo
- [ ] Testes validam autorização (role Admin)
- [ ] Testes validam formato CSV

### Documentação
- [ ] API endpoints documentados no Swagger
- [ ] Dashboard acessível via rota de admin
- [ ] Instruções de uso para export CSV
