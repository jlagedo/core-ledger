namespace CoreLedger.Application.Assistente.Services;

using System.Globalization;
using System.Text;
using DTOs;
using Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Options;
using Prompts;

public class PureModelAssistenteService : IAssistenteService
{
    private readonly ILlmService _llmService;
    private readonly StaticAssistenteService _staticService;
    private readonly PureModelOptions _options;
    private readonly ILogger<PureModelAssistenteService> _logger;

    private static readonly Dictionary<string, string> TipoNormalizacao = new(StringComparer.OrdinalIgnoreCase)
    {
        { "referencia", "referencia" },
        { "referência", "referencia" },
        { "sugestao", "sugestao" },
        { "sugestão", "sugestao" },
        { "alerta", "alerta" },
        { "informacao", "informacao" },
        { "informação", "informacao" }
    };

    public PureModelAssistenteService(
        ILlmService llmService,
        StaticAssistenteService staticService,
        IOptions<PureModelOptions> options,
        ILogger<PureModelAssistenteService> logger)
    {
        _llmService = llmService;
        _staticService = staticService;
        _options = options.Value;
        _logger = logger;
    }

    public async Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default)
    {
        _logger.LogInformation("Iniciando obtenção de dicas para etapa {Etapa}, tipo fundo {TipoFundo}",
            request.Etapa, request.TipoFundo);

        try
        {
            var systemPrompt = DicasPromptTemplate.GetSystemPrompt();
            var userPrompt = DicasPromptTemplate.BuildUserPrompt(request);

            var llmOptions = new LlmOptions
            {
                Temperature = _options.Temperature,
                MaxTokens = _options.MaxTokens
            };

            var llmResponse = await _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                systemPrompt,
                userPrompt,
                llmOptions,
                ct);

            if (llmResponse?.Dicas is null || llmResponse.Dicas.Count == 0)
            {
                _logger.LogWarning("LLM retornou resposta vazia para etapa {Etapa}, usando fallback estático",
                    request.Etapa);
                return await _staticService.ObterDicasAsync(request, ct);
            }

            var dicas = MapLlmDicasToDto(llmResponse.Dicas, request.Etapa);

            _logger.LogInformation("LLM gerou {Count} dicas para etapa {Etapa}",
                dicas.Count, request.Etapa);

            return new DicasResponse
            {
                Dicas = dicas,
                TemMaisDicas = llmResponse.Dicas.Count > _options.MaxDicas,
                Fonte = "claude"
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erro ao obter dicas do LLM para etapa {Etapa}, usando fallback estático",
                request.Etapa);
            return await _staticService.ObterDicasAsync(request, ct);
        }
    }

    public async Task<DicasResponse> ObterDicasPorEtapaAsync(
        int etapaId,
        string? tipoFundo = null,
        string? publicoAlvo = null,
        CancellationToken ct = default)
    {
        var request = new DicasRequest
        {
            Etapa = etapaId,
            TipoFundo = tipoFundo,
            PublicoAlvo = publicoAlvo
        };

        return await ObterDicasAsync(request, ct);
    }

    public Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default)
    {
        return _staticService.RegistrarFeedbackAsync(request, ct);
    }

    private IReadOnlyList<DicaDto> MapLlmDicasToDto(IReadOnlyList<LlmDica> llmDicas, int etapa)
    {
        var dicas = new List<DicaDto>();

        for (var i = 0; i < llmDicas.Count && i < _options.MaxDicas; i++)
        {
            var llmDica = llmDicas[i];
            var id = $"llm-{etapa}-{i:D3}";
            var tipo = NormalizeTipo(llmDica.Tipo);
            var relevancia = CalculateRelevancia(i);

            dicas.Add(new DicaDto
            {
                Id = id,
                Tipo = tipo,
                Titulo = llmDica.Titulo,
                Conteudo = llmDica.Conteudo,
                Relevancia = relevancia,
                Fonte = ParseFonte(llmDica.Fonte)
            });
        }

        return dicas;
    }

    private static string NormalizeTipo(string tipo)
    {
        if (TipoNormalizacao.TryGetValue(tipo, out var normalized))
            return normalized;

        return "informacao";
    }

    private static double CalculateRelevancia(int index)
    {
        return 0.9 - (index * 0.05);
    }

    private static FonteDicaDto? ParseFonte(string? fonte)
    {
        if (string.IsNullOrWhiteSpace(fonte))
            return null;

        return new FonteDicaDto
        {
            Documento = fonte
        };
    }
}
