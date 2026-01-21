namespace CoreLedger.Application.Assistente.Services;

using DTOs;
using Interfaces;
using Microsoft.Extensions.Logging;

public class StaticAssistenteService : IAssistenteService
{
    private readonly ILogger<StaticAssistenteService> _logger;
    private readonly Dictionary<int, List<DicaDto>> _dicasPorEtapa;

    public StaticAssistenteService(ILogger<StaticAssistenteService> logger)
    {
        _logger = logger;
        _dicasPorEtapa = InicializarDicas();
    }

    public Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default)
    {
        _logger.LogInformation("Obtendo dicas para etapa {Etapa}", request.Etapa);

        var dicas = _dicasPorEtapa.GetValueOrDefault(request.Etapa, new List<DicaDto>());

        // Filtrar por campoAtivo se fornecido (usando ContextoFormulario como proxy para campoAtivo)
        if (request.ContextoFormulario?.ContainsKey("campoAtivo") == true)
        {
            var campoAtivo = request.ContextoFormulario["campoAtivo"]?.ToString();
            if (!string.IsNullOrEmpty(campoAtivo))
            {
                dicas = dicas.Where(d =>
                    d.CamposRelacionados?.Any(c => c.Equals(campoAtivo, StringComparison.OrdinalIgnoreCase)) == true
                ).ToList();
            }
        }

        // Ordenar por relevância decrescente
        var dicasOrdenadas = dicas.OrderByDescending(d => d.Relevancia).ToList();

        _logger.LogInformation("Retornando {Count} dicas para etapa {Etapa}", dicasOrdenadas.Count, request.Etapa);

        return Task.FromResult(new DicasResponse
        {
            Dicas = dicasOrdenadas,
            TemMaisDicas = false,
            Fonte = "static"
        });
    }

    public Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo = null, string? publicoAlvo = null, CancellationToken ct = default)
    {
        _logger.LogInformation("Obtendo dicas para etapaId {EtapaId}", etapaId);

        var dicas = _dicasPorEtapa.GetValueOrDefault(etapaId, new List<DicaDto>());

        // MVP: Ignorar filtros de tipoFundo e publicoAlvo
        // Ordenar por relevância decrescente
        var dicasOrdenadas = dicas.OrderByDescending(d => d.Relevancia).ToList();

        _logger.LogInformation("Retornando {Count} dicas para etapaId {EtapaId}", dicasOrdenadas.Count, etapaId);

        return Task.FromResult(new DicasResponse
        {
            Dicas = dicasOrdenadas,
            TemMaisDicas = false,
            Fonte = "static"
        });
    }

    public Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
    {
        _logger.LogInformation(
            "Feedback registrado - DicaId: {DicaId}, Util: {Util}",
            request.DicaId,
            request.Util);

        return Task.CompletedTask;
    }

    private Dictionary<int, List<DicaDto>> InicializarDicas()
    {
        return new Dictionary<int, List<DicaDto>>
        {
            {
                1, new List<DicaDto>
                {
                    new()
                    {
                        Id = "id-001",
                        Tipo = "informacao",
                        Titulo = "Nome do Fundo",
                        Conteudo = "O nome do fundo deve ser claro e representativo.",
                        Relevancia = 0.9,
                        CamposRelacionados = new[] { "nome", "nomeFantasia" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "CVM 175",
                            Secao = "Identificação",
                            DataAtualizacao = "2024-01-15"
                        }
                    },
                    new()
                    {
                        Id = "id-002",
                        Tipo = "sugestao",
                        Titulo = "CNPJ",
                        Conteudo = "O CNPJ deve estar no formato válido XX.XXX.XXX/XXXX-XX.",
                        Relevancia = 0.85,
                        CamposRelacionados = new[] { "cnpj" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "Receita Federal",
                            Secao = "Cadastro",
                            DataAtualizacao = "2024-01-10"
                        }
                    }
                }
            },
            {
                2, new List<DicaDto>
                {
                    new()
                    {
                        Id = "cl-001",
                        Tipo = "referencia",
                        Titulo = "Classificação CVM",
                        Conteudo = "A classificação CVM define a categoria regulatória do fundo.",
                        Relevancia = 0.92,
                        CamposRelacionados = new[] { "classificacaoCvm" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "CVM 175",
                            Secao = "Classificação",
                            DataAtualizacao = "2024-01-15"
                        }
                    }
                }
            },
            {
                5, new List<DicaDto>
                {
                    new()
                    {
                        Id = "tx-001",
                        Tipo = "referencia",
                        Titulo = "Taxa de Administração",
                        Conteudo = "A taxa de administração é cobrada anualmente sobre o patrimônio líquido.",
                        Relevancia = 0.95,
                        CamposRelacionados = new[] { "taxaAdministracao" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "CVM 175",
                            Secao = "Taxas",
                            DataAtualizacao = "2024-01-15"
                        }
                    },
                    new()
                    {
                        Id = "tx-002",
                        Tipo = "sugestao",
                        Titulo = "High Water Mark",
                        Conteudo = "High Water Mark garante que a taxa de performance só seja cobrada sobre novos ganhos.",
                        Relevancia = 0.88,
                        CamposRelacionados = new[] { "highWaterMark", "taxaPerformance" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "ANBIMA",
                            Secao = "Melhores Práticas",
                            DataAtualizacao = "2024-01-12"
                        }
                    },
                    new()
                    {
                        Id = "tx-003",
                        Tipo = "alerta",
                        Titulo = "Taxa de Performance",
                        Conteudo = "A taxa de performance deve ter um índice de referência (benchmark) claro.",
                        Relevancia = 0.82,
                        CamposRelacionados = new[] { "taxaPerformance" },
                        Fonte = new FonteDicaDto
                        {
                            Documento = "CVM 175",
                            Secao = "Performance",
                            DataAtualizacao = "2024-01-15"
                        }
                    }
                }
            }
        };
    }
}
