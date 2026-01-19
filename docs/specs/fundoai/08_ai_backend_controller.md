# Slice 08: Backend Controller

## Objective

Create the API controller for the Best Practices Assistant with endpoints that return static data (MVP phase).

## Scope

- Create AssistenteController with REST endpoints
- Implement static data provider service
- POST /api/v1/assistente/dicas - Get contextual tips
- GET /api/v1/assistente/dicas/etapa/{etapaId} - Get tips by step
- POST /api/v1/assistente/feedback - Submit feedback (logs only for MVP)

## Technical Details

### File Locations

```
apps/core-ledger-api/
└── Controllers/
    └── AssistenteController.cs

libs/core-ledger-dotnet/
└── CoreLedger.Application/
    └── Assistente/
        ├── Interfaces/
        │   └── IAssistenteService.cs
        └── Services/
            └── StaticAssistenteService.cs
```

### Service Interface

```csharp
// CoreLedger.Application/Assistente/Interfaces/IAssistenteService.cs
namespace CoreLedger.Application.Assistente.Interfaces;

using CoreLedger.Application.Assistente.DTOs;

public interface IAssistenteService
{
    Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default);
    Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo = null, string? publicoAlvo = null, CancellationToken ct = default);
    Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default);
}
```

### Static Service Implementation (MVP)

```csharp
// CoreLedger.Application/Assistente/Services/StaticAssistenteService.cs
namespace CoreLedger.Application.Assistente.Services;

using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using Microsoft.Extensions.Logging;

public class StaticAssistenteService : IAssistenteService
{
    private readonly ILogger<StaticAssistenteService> _logger;

    // Static tips database - same structure as frontend
    private static readonly Dictionary<int, List<DicaDto>> DicasPorEtapa = new()
    {
        [1] = new List<DicaDto> // Identificação
        {
            new()
            {
                Id = "id-001",
                Tipo = "informacao",
                Titulo = "Nome do Fundo",
                Conteudo = "O nome deve seguir as regras da **CVM** e incluir a classificação ANBIMA quando aplicável.",
                Fonte = new FonteDicaDto
                {
                    Documento = "Resolução CVM 175",
                    Secao = "Art. 8º",
                    DataAtualizacao = "2025-12-01"
                },
                Relevancia = 0.9,
                CamposRelacionados = new[] { "nome", "nomeFantasia" }
            },
            new()
            {
                Id = "id-002",
                Tipo = "sugestao",
                Titulo = "CNPJ",
                Conteudo = "Certifique-se de que o CNPJ está ativo na Receita Federal antes de prosseguir.",
                Relevancia = 0.85,
                CamposRelacionados = new[] { "cnpj" }
            }
        },
        [2] = new List<DicaDto> // Classificação
        {
            new()
            {
                Id = "cl-001",
                Tipo = "referencia",
                Titulo = "Classificação CVM",
                Conteudo = "A classificação CVM determina as regras de enquadramento e limites de concentração do fundo.",
                Fonte = new FonteDicaDto
                {
                    Documento = "Resolução CVM 175",
                    Secao = "Anexo Normativo I",
                    DataAtualizacao = "2025-12-01"
                },
                Relevancia = 0.95,
                CamposRelacionados = new[] { "classificacaoCvm" }
            }
        },
        [5] = new List<DicaDto> // Taxas
        {
            new()
            {
                Id = "tx-001",
                Tipo = "referencia",
                Titulo = "Taxa de Administração",
                Conteudo = "Para fundos **Multimercado** destinados a Investidores Qualificados, a taxa média de mercado está entre **1.5% e 2.0% a.a.**",
                Fonte = new FonteDicaDto
                {
                    Documento = "Pesquisa de Taxas ANBIMA",
                    DataAtualizacao = "2026-01-10"
                },
                Relevancia = 0.95,
                CamposRelacionados = new[] { "taxaAdministracao" }
            },
            new()
            {
                Id = "tx-002",
                Tipo = "sugestao",
                Titulo = "High Water Mark",
                Conteudo = "Considere implementar **High Water Mark** para taxa de performance. Esta prática é bem vista pelo mercado e oferece proteção ao cotista.",
                Fonte = new FonteDicaDto
                {
                    Documento = "Código ANBIMA de Melhores Práticas",
                    Secao = "Art. 15",
                    DataAtualizacao = "2025-12-01"
                },
                Relevancia = 0.88,
                CamposRelacionados = new[] { "highWaterMark", "taxaPerformance" }
            },
            new()
            {
                Id = "tx-003",
                Tipo = "alerta",
                Titulo = "Taxa de Performance",
                Conteudo = "Taxas de performance acima de **20%** podem ser questionadas por investidores institucionais. Avalie o posicionamento competitivo.",
                Relevancia = 0.82,
                CamposRelacionados = new[] { "taxaPerformance" }
            }
        }
        // Add more steps as needed...
    };

    public StaticAssistenteService(ILogger<StaticAssistenteService> logger)
    {
        _logger = logger;
    }

    public Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default)
    {
        _logger.LogInformation(
            "Obtendo dicas para etapa {Etapa}, campo ativo: {CampoAtivo}",
            request.Etapa,
            request.CampoAtivo);

        var dicas = GetDicasForEtapa(request.Etapa);

        // Filter by active field if provided
        if (!string.IsNullOrEmpty(request.CampoAtivo))
        {
            dicas = dicas
                .Where(d => d.CamposRelacionados.Contains(request.CampoAtivo))
                .ToList();
        }

        // Sort by relevance
        dicas = dicas.OrderByDescending(d => d.Relevancia).ToList();

        return Task.FromResult(new DicasResponse
        {
            Dicas = dicas,
            TemMaisDicas = false
        });
    }

    public Task<DicasResponse> ObterDicasPorEtapaAsync(
        int etapaId,
        string? tipoFundo = null,
        string? publicoAlvo = null,
        CancellationToken ct = default)
    {
        _logger.LogInformation("Obtendo dicas para etapa {EtapaId}", etapaId);

        var dicas = GetDicasForEtapa(etapaId)
            .OrderByDescending(d => d.Relevancia)
            .ToList();

        return Task.FromResult(new DicasResponse
        {
            Dicas = dicas,
            TemMaisDicas = false
        });
    }

    public Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
    {
        // MVP: Just log the feedback
        _logger.LogInformation(
            "Feedback recebido - DicaId: {DicaId}, Útil: {Util}, Etapa: {Etapa}",
            request.DicaId,
            request.Util,
            request.Contexto?.Etapa);

        return Task.CompletedTask;
    }

    private static List<DicaDto> GetDicasForEtapa(int etapa)
    {
        return DicasPorEtapa.TryGetValue(etapa, out var dicas)
            ? new List<DicaDto>(dicas)
            : new List<DicaDto>();
    }
}
```

### Controller

```csharp
// apps/core-ledger-api/Controllers/AssistenteController.cs
namespace CoreLedger.Api.Controllers;

using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/v1/assistente")]
[Authorize]
public class AssistenteController : ControllerBase
{
    private readonly IAssistenteService _assistenteService;
    private readonly ILogger<AssistenteController> _logger;

    public AssistenteController(
        IAssistenteService assistenteService,
        ILogger<AssistenteController> logger)
    {
        _assistenteService = assistenteService;
        _logger = logger;
    }

    /// <summary>
    /// Obtém dicas contextuais baseadas no estado atual do formulário.
    /// </summary>
    [HttpPost("dicas")]
    [ProducesResponseType(typeof(DicasResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<DicasResponse>> ObterDicas(
        [FromBody] DicasRequest request,
        CancellationToken ct)
    {
        if (request.Etapa < 1 || request.Etapa > 8)
        {
            return BadRequest("Etapa deve estar entre 1 e 8");
        }

        var response = await _assistenteService.ObterDicasAsync(request, ct);
        return Ok(response);
    }

    /// <summary>
    /// Obtém dicas pré-carregadas para uma etapa específica.
    /// </summary>
    [HttpGet("dicas/etapa/{etapaId:int}")]
    [ProducesResponseType(typeof(DicasResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<DicasResponse>> ObterDicasPorEtapa(
        int etapaId,
        [FromQuery] string? tipoFundo = null,
        [FromQuery] string? publicoAlvo = null,
        CancellationToken ct = default)
    {
        if (etapaId < 1 || etapaId > 8)
        {
            return BadRequest("Etapa deve estar entre 1 e 8");
        }

        var response = await _assistenteService.ObterDicasPorEtapaAsync(
            etapaId, tipoFundo, publicoAlvo, ct);

        return Ok(response);
    }

    /// <summary>
    /// Registra feedback do usuário sobre uma dica.
    /// </summary>
    [HttpPost("feedback")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegistrarFeedback(
        [FromBody] FeedbackRequest request,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(request.DicaId))
        {
            return BadRequest("DicaId é obrigatório");
        }

        await _assistenteService.RegistrarFeedbackAsync(request, ct);
        return NoContent();
    }
}
```

### Dependency Injection Registration

```csharp
// In Program.cs or DI configuration
services.AddScoped<IAssistenteService, StaticAssistenteService>();
```

## Acceptance Criteria

- [ ] IAssistenteService interface created
- [ ] StaticAssistenteService implemented with hardcoded tips
- [ ] AssistenteController created with all three endpoints
- [ ] POST /api/v1/assistente/dicas returns tips based on request
- [ ] GET /api/v1/assistente/dicas/etapa/{id} returns tips for step
- [ ] POST /api/v1/assistente/feedback logs feedback (204 response)
- [ ] Proper validation on etapa parameter
- [ ] Service registered in DI container
- [ ] Endpoints require authorization
- [ ] OpenAPI documentation generated

## Test Plan

### Unit Tests

```csharp
public class StaticAssistenteServiceTests
{
    private readonly StaticAssistenteService _service;

    public StaticAssistenteServiceTests()
    {
        var logger = new NullLogger<StaticAssistenteService>();
        _service = new StaticAssistenteService(logger);
    }

    [Fact]
    public async Task ObterDicasAsync_Etapa5_ReturnsTaxasDicas()
    {
        var request = new DicasRequest { Etapa = 5 };

        var response = await _service.ObterDicasAsync(request);

        Assert.NotEmpty(response.Dicas);
        Assert.Contains(response.Dicas, d => d.CamposRelacionados.Contains("taxaAdministracao"));
    }

    [Fact]
    public async Task ObterDicasAsync_WithCampoAtivo_FiltersDicas()
    {
        var request = new DicasRequest
        {
            Etapa = 5,
            CampoAtivo = "taxaPerformance"
        };

        var response = await _service.ObterDicasAsync(request);

        Assert.All(response.Dicas, d =>
            Assert.Contains("taxaPerformance", d.CamposRelacionados));
    }

    [Fact]
    public async Task ObterDicasPorEtapaAsync_UnknownEtapa_ReturnsEmpty()
    {
        var response = await _service.ObterDicasPorEtapaAsync(99);

        Assert.Empty(response.Dicas);
    }

    [Fact]
    public async Task RegistrarFeedbackAsync_DoesNotThrow()
    {
        var request = new FeedbackRequest
        {
            DicaId = "test-001",
            Util = true
        };

        await _service.RegistrarFeedbackAsync(request);
        // Should complete without exception
    }
}

public class AssistenteControllerTests
{
    [Fact]
    public async Task ObterDicas_InvalidEtapa_ReturnsBadRequest()
    {
        var controller = CreateController();
        var request = new DicasRequest { Etapa = 0 };

        var result = await controller.ObterDicas(request, CancellationToken.None);

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }

    [Fact]
    public async Task ObterDicasPorEtapa_ValidEtapa_ReturnsOk()
    {
        var controller = CreateController();

        var result = await controller.ObterDicasPorEtapa(5);

        Assert.IsType<OkObjectResult>(result.Result);
    }

    // Helper method to create controller with mock service
    private AssistenteController CreateController()
    {
        var mockService = new Mock<IAssistenteService>();
        mockService
            .Setup(s => s.ObterDicasPorEtapaAsync(It.IsAny<int>(), It.IsAny<string?>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new DicasResponse { Dicas = new List<DicaDto>(), TemMaisDicas = false });

        return new AssistenteController(mockService.Object, new NullLogger<AssistenteController>());
    }
}
```

### Integration Tests

```csharp
public class AssistenteApiTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public AssistenteApiTests(WebApplicationFactory<Program> factory)
    {
        _client = factory.CreateClient();
        // Setup authentication...
    }

    [Fact]
    public async Task GetDicasPorEtapa_ReturnsSuccess()
    {
        var response = await _client.GetAsync("/api/v1/assistente/dicas/etapa/5");

        response.EnsureSuccessStatusCode();
        var content = await response.Content.ReadFromJsonAsync<DicasResponse>();
        Assert.NotNull(content);
    }
}
```

### Manual Testing

1. Start API: `nx serve core-ledger-api`
2. Use Swagger UI or curl:
   ```bash
   # Get tips for step 5
   curl -X GET "http://localhost:5071/api/v1/assistente/dicas/etapa/5" \
     -H "Authorization: Bearer {token}"

   # Get contextual tips
   curl -X POST "http://localhost:5071/api/v1/assistente/dicas" \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer {token}" \
     -d '{"etapa": 5, "campoAtivo": "taxaAdministracao"}'

   # Submit feedback
   curl -X POST "http://localhost:5071/api/v1/assistente/feedback" \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer {token}" \
     -d '{"dicaId": "tx-001", "util": true}'
   ```

## Dependencies

- Slice 07: Backend Models

## Estimated Effort

Medium - Controller, service, and DI setup
