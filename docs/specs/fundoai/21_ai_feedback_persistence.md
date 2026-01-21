# Slice 21: Feedback Persistence (Deferred - Phase 6)

## Objective

Store user feedback in the database for analytics and model improvement.

## Scope

- Database table for feedback (already created in Slice 10)
- Repository for feedback operations
- Analytics queries
- Admin dashboard for feedback insights
- Export feedback for model training

## Technical Details

### Feedback Repository

```csharp
// CoreLedger.Application/Assistente/Interfaces/IFeedbackRepository.cs
namespace CoreLedger.Application.Assistente.Interfaces;

public interface IFeedbackRepository
{
    Task AddAsync(FeedbackDica feedback, CancellationToken ct = default);
    Task<FeedbackStats> GetStatsAsync(DateRange? range = null, CancellationToken ct = default);
    Task<IReadOnlyList<FeedbackDica>> GetRecentAsync(int count = 100, CancellationToken ct = default);
    Task<IReadOnlyList<DicaFeedbackSummary>> GetDicaSummariesAsync(CancellationToken ct = default);
}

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

### Repository Implementation

```csharp
// CoreLedger.Infrastructure/Repositories/FeedbackRepository.cs
namespace CoreLedger.Infrastructure.Repositories;

public class FeedbackRepository : IFeedbackRepository
{
    private readonly CoreLedgerDbContext _context;

    public FeedbackRepository(CoreLedgerDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(FeedbackDica feedback, CancellationToken ct = default)
    {
        await _context.FeedbackDicas.AddAsync(feedback, ct);
        await _context.SaveChangesAsync(ct);
    }

    public async Task<FeedbackStats> GetStatsAsync(DateRange? range = null, CancellationToken ct = default)
    {
        var query = _context.FeedbackDicas.AsQueryable();

        if (range is not null)
        {
            query = query.Where(f => f.CreatedAt >= range.Start && f.CreatedAt <= range.End);
        }

        var total = await query.CountAsync(ct);
        var positive = await query.CountAsync(f => f.Util, ct);
        var negative = total - positive;

        var byEtapa = await query
            .Where(f => f.Etapa.HasValue)
            .GroupBy(f => f.Etapa!.Value)
            .Select(g => new FeedbackByEtapa(
                g.Key,
                g.Count(f => f.Util),
                g.Count(f => !f.Util)))
            .ToDictionaryAsync(x => x.Etapa, ct);

        return new FeedbackStats(
            total,
            positive,
            negative,
            total > 0 ? (double)positive / total : 0,
            byEtapa);
    }

    public async Task<IReadOnlyList<FeedbackDica>> GetRecentAsync(int count = 100, CancellationToken ct = default)
    {
        return await _context.FeedbackDicas
            .OrderByDescending(f => f.CreatedAt)
            .Take(count)
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<DicaFeedbackSummary>> GetDicaSummariesAsync(CancellationToken ct = default)
    {
        return await _context.FeedbackDicas
            .GroupBy(f => f.DicaId)
            .Select(g => new DicaFeedbackSummary(
                g.Key,
                g.Count(f => f.Util),
                g.Count(f => !f.Util),
                g.Count(f => f.Util) / (double)g.Count()))
            .OrderByDescending(s => s.PositiveCount + s.NegativeCount)
            .Take(50)
            .ToListAsync(ct);
    }
}
```

### Updated Assistente Service

```csharp
// Update RagAssistenteService or StaticAssistenteService
public async Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
{
    var feedback = FeedbackDica.Create(
        request.DicaId,
        request.Util,
        GetCurrentUserId(), // From HttpContext
        request.Contexto?.Etapa,
        request.Contexto?.TipoFundo,
        request.Contexto?.CampoAtivo);

    await _feedbackRepository.AddAsync(feedback, ct);

    _logger.LogInformation(
        "Feedback stored: DicaId={DicaId}, Util={Util}, Etapa={Etapa}",
        request.DicaId,
        request.Util,
        request.Contexto?.Etapa);
}
```

### Analytics Endpoint

```csharp
// Add to AssistenteController
[HttpGet("feedback/stats")]
[Authorize(Roles = "Admin")]
public async Task<ActionResult<FeedbackStats>> GetFeedbackStats(
    [FromQuery] DateTime? startDate = null,
    [FromQuery] DateTime? endDate = null,
    CancellationToken ct = default)
{
    DateRange? range = startDate.HasValue && endDate.HasValue
        ? new DateRange(startDate.Value, endDate.Value)
        : null;

    var stats = await _feedbackRepository.GetStatsAsync(range, ct);
    return Ok(stats);
}

[HttpGet("feedback/dicas")]
[Authorize(Roles = "Admin")]
public async Task<ActionResult<IReadOnlyList<DicaFeedbackSummary>>> GetDicaSummaries(
    CancellationToken ct)
{
    var summaries = await _feedbackRepository.GetDicaSummariesAsync(ct);
    return Ok(summaries);
}

[HttpGet("feedback/export")]
[Authorize(Roles = "Admin")]
public async Task<IActionResult> ExportFeedback(
    [FromQuery] DateTime? startDate = null,
    [FromQuery] DateTime? endDate = null,
    CancellationToken ct = default)
{
    var feedback = await _feedbackRepository.GetRecentAsync(10000, ct);

    // Convert to CSV
    var csv = new StringBuilder();
    csv.AppendLine("DicaId,Util,Etapa,TipoFundo,CampoAtivo,CreatedAt");

    foreach (var f in feedback)
    {
        csv.AppendLine($"{f.DicaId},{f.Util},{f.Etapa},{f.TipoFundo},{f.CampoAtivo},{f.CreatedAt:O}");
    }

    return File(Encoding.UTF8.GetBytes(csv.ToString()), "text/csv", "feedback-export.csv");
}
```

### Admin Dashboard Component

```typescript
// feedback-dashboard.component.ts
@Component({
  selector: 'app-feedback-dashboard',
  standalone: true,
  imports: [CommonModule, NgChartsModule],
  templateUrl: './feedback-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FeedbackDashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);

  stats = signal<FeedbackStats | null>(null);
  dicaSummaries = signal<DicaFeedbackSummary[]>([]);
  loading = signal(true);

  // Chart data
  pieChartData = computed(() => {
    const s = this.stats();
    if (!s) return null;
    return {
      labels: ['Útil', 'Não útil'],
      datasets: [{
        data: [s.positiveFeedback, s.negativeFeedback],
        backgroundColor: ['#28a745', '#dc3545']
      }]
    };
  });

  barChartData = computed(() => {
    const s = this.stats();
    if (!s) return null;

    const labels = Object.keys(s.byEtapa).map(e => `Etapa ${e}`);
    const positive = Object.values(s.byEtapa).map(e => e.positive);
    const negative = Object.values(s.byEtapa).map(e => e.negative);

    return {
      labels,
      datasets: [
        { label: 'Útil', data: positive, backgroundColor: '#28a745' },
        { label: 'Não útil', data: negative, backgroundColor: '#dc3545' }
      ]
    };
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);

    forkJoin([
      this.http.get<FeedbackStats>('/api/v1/assistente/feedback/stats'),
      this.http.get<DicaFeedbackSummary[]>('/api/v1/assistente/feedback/dicas')
    ]).subscribe({
      next: ([stats, summaries]) => {
        this.stats.set(stats);
        this.dicaSummaries.set(summaries);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  exportFeedback(): void {
    window.open('/api/v1/assistente/feedback/export', '_blank');
  }
}
```

### Dashboard Template

```html
<!-- feedback-dashboard.component.html -->
<div class="feedback-dashboard">
  <header class="d-flex justify-content-between align-items-center mb-4">
    <h2>Feedback do Assistente</h2>
    <button class="btn btn-outline-primary" (click)="exportFeedback()">
      <i class="bi bi-download"></i> Exportar CSV
    </button>
  </header>

  @if (loading()) {
    <div class="text-center py-5">
      <div class="spinner-border"></div>
    </div>
  } @else if (stats()) {
    <!-- Summary Cards -->
    <div class="row g-3 mb-4">
      <div class="col-md-3">
        <div class="card text-center">
          <div class="card-body">
            <h3 class="display-6">{{ stats()!.totalFeedback }}</h3>
            <small class="text-muted">Total Feedbacks</small>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center">
          <div class="card-body">
            <h3 class="display-6 text-success">{{ stats()!.positiveFeedback }}</h3>
            <small class="text-muted">Útil</small>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center">
          <div class="card-body">
            <h3 class="display-6 text-danger">{{ stats()!.negativeFeedback }}</h3>
            <small class="text-muted">Não útil</small>
          </div>
        </div>
      </div>
      <div class="col-md-3">
        <div class="card text-center">
          <div class="card-body">
            <h3 class="display-6">{{ (stats()!.positiveRate * 100) | number:'1.1-1' }}%</h3>
            <small class="text-muted">Taxa de Aprovação</small>
          </div>
        </div>
      </div>
    </div>

    <!-- Charts -->
    <div class="row g-4">
      <div class="col-md-4">
        <div class="card">
          <div class="card-header">Distribuição de Feedback</div>
          <div class="card-body">
            @if (pieChartData()) {
              <canvas baseChart [data]="pieChartData()!" type="pie"></canvas>
            }
          </div>
        </div>
      </div>
      <div class="col-md-8">
        <div class="card">
          <div class="card-header">Feedback por Etapa</div>
          <div class="card-body">
            @if (barChartData()) {
              <canvas baseChart [data]="barChartData()!" type="bar"></canvas>
            }
          </div>
        </div>
      </div>
    </div>

    <!-- Top Dicas Table -->
    <div class="card mt-4">
      <div class="card-header">Dicas mais Avaliadas</div>
      <div class="table-responsive">
        <table class="table mb-0">
          <thead>
            <tr>
              <th>Dica ID</th>
              <th>Positivo</th>
              <th>Negativo</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            @for (dica of dicaSummaries(); track dica.dicaId) {
              <tr>
                <td><code>{{ dica.dicaId }}</code></td>
                <td class="text-success">{{ dica.positiveCount }}</td>
                <td class="text-danger">{{ dica.negativeCount }}</td>
                <td>
                  <div class="progress" style="height: 20px;">
                    <div
                      class="progress-bar bg-success"
                      [style.width.%]="dica.score * 100">
                      {{ (dica.score * 100) | number:'1.0-0' }}%
                    </div>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  }
</div>
```

## Acceptance Criteria

- [ ] Feedback stored in database
- [ ] Repository with stats queries
- [ ] Stats endpoint with date filtering
- [ ] Per-dica summary endpoint
- [ ] CSV export functionality
- [ ] Admin dashboard with charts
- [ ] Shows feedback by etapa
- [ ] Shows top-rated and bottom-rated tips

## Test Plan

### Unit Tests

```csharp
public class FeedbackRepositoryTests
{
    [Fact]
    public async Task GetStatsAsync_CalculatesCorrectly()
    {
        // Add feedback records
        // Get stats
        // Verify calculations
    }

    [Fact]
    public async Task GetDicaSummariesAsync_GroupsCorrectly()
    {
        // Add feedback for multiple dicas
        // Get summaries
        // Verify grouping
    }
}
```

### Integration Tests

```csharp
public class FeedbackApiTests
{
    [Fact]
    public async Task SubmitFeedback_StoresInDatabase()
    {
        // POST feedback
        // GET stats
        // Verify count increased
    }

    [Fact]
    public async Task ExportFeedback_ReturnsCsv()
    {
        // GET export
        // Verify content type
        // Verify CSV format
    }
}
```

### Manual Testing

1. Submit feedback on tips
2. Navigate to admin dashboard
3. Verify stats update
4. Click export - verify CSV downloads
5. Check charts render correctly

## Dependencies

- Slice 06: Feedback UI
- Slice 08: Backend Controller

## Estimated Effort

Medium - Database operations and admin UI
