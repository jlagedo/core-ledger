using System.Net;
using System.Net.Http.Json;
using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Assistente.Options;
using CoreLedger.Application.Assistente.Prompts;
using CoreLedger.Application.Assistente.Services;
using CoreLedger.Infrastructure.Options;
using CoreLedger.Infrastructure.Services;
using CoreLedger.IntegrationTests.Attributes;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CoreLedger.IntegrationTests.Services;

public class PureModelAssistenteServiceIntegrationTests
{
    private readonly ILogger<ClaudeLlmService> _llmLogger;
    private readonly ILogger<StaticAssistenteService> _staticLogger;
    private readonly ILogger<PureModelAssistenteService> _pureModelLogger;

    public PureModelAssistenteServiceIntegrationTests()
    {
        var loggerFactory = LoggerFactory.Create(builder => builder.AddConsole());
        _llmLogger = loggerFactory.CreateLogger<ClaudeLlmService>();
        _staticLogger = loggerFactory.CreateLogger<StaticAssistenteService>();
        _pureModelLogger = loggerFactory.CreateLogger<PureModelAssistenteService>();
    }

    private ILlmService CreateLlmService()
    {
        var apiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY")
            ?? throw new InvalidOperationException("ANTHROPIC_API_KEY not set");

        var options = Options.Create(new ClaudeOptions
        {
            ApiKey = apiKey,
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 1024,
            Temperature = 0.7,
            TimeoutSeconds = 30,
            MaxRetries = 2
        });

        var httpClient = new HttpClient();
        return new ClaudeLlmService(httpClient, options, _llmLogger);
    }

    private PureModelAssistenteService CreateService()
    {
        var llmService = CreateLlmService();
        var staticService = new StaticAssistenteService(_staticLogger);
        var options = Options.Create(new PureModelOptions
        {
            Enabled = true,
            Temperature = 0.7,
            MaxTokens = 1024,
            MaxDicas = 3
        });

        return new PureModelAssistenteService(llmService, staticService, options, _pureModelLogger);
    }

    #region Integration com Claude Real

    [RequiresApiKeyFact]
    public async Task ObterDicasAsync_ComClaudeReal_RetornaDicasGeradas()
    {
        // Arrange
        var service = CreateService();
        var request = new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "FIM",
            PublicoAlvo = "Investidor Qualificado"
        };

        // Act
        var result = await service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("claude", result.Fonte);
    }

    [RequiresApiKeyFact]
    public async Task ObterDicasAsync_ResponseIncluiCampoFonteClaude()
    {
        // Arrange
        var service = CreateService();
        var request = new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "Multimercado",
            PublicoAlvo = "Investidor Qualificado"
        };

        // Act
        var result = await service.ObterDicasAsync(request);

        // Assert
        Assert.Equal("claude", result.Fonte);
    }

    [RequiresApiKeyFact]
    public async Task ObterDicasAsync_ValidaEstruturaCompletaDeDicasResponse()
    {
        // Arrange
        var service = CreateService();
        var request = new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "FIA"
        };

        // Act
        var result = await service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotNull(result.Dicas);
        Assert.NotEmpty(result.Dicas);

        foreach (var dica in result.Dicas)
        {
            Assert.NotNull(dica.Id);
            Assert.StartsWith("llm-5-", dica.Id);
            Assert.NotNull(dica.Tipo);
            Assert.Contains(dica.Tipo, new[] { "referencia", "sugestao", "alerta", "informacao" });
            Assert.NotNull(dica.Titulo);
            Assert.NotEmpty(dica.Titulo);
            Assert.NotNull(dica.Conteudo);
            Assert.NotEmpty(dica.Conteudo);
            Assert.True(dica.Relevancia > 0);
            Assert.True(dica.Relevancia <= 1);
        }
    }

    [RequiresApiKeyFact]
    public async Task ObterDicasPorEtapaAsync_ComClaudeReal_RetornaDicas()
    {
        // Arrange
        var service = CreateService();

        // Act
        var result = await service.ObterDicasPorEtapaAsync(5, "Multimercado", "Investidor Qualificado");

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("claude", result.Fonte);
    }

    #endregion

    #region Verificação de IDs gerados

    [RequiresApiKeyFact]
    public async Task ObterDicasAsync_IdsGeradosNoFormatoCorreto()
    {
        // Arrange
        var service = CreateService();
        var request = new DicasRequest { Etapa = 5 };

        // Act
        var result = await service.ObterDicasAsync(request);

        // Assert
        for (var i = 0; i < result.Dicas.Count; i++)
        {
            var expectedId = $"llm-5-{i:D3}";
            Assert.Equal(expectedId, result.Dicas[i].Id);
        }
    }

    #endregion

    #region Verificação de Relevância

    [RequiresApiKeyFact]
    public async Task ObterDicasAsync_RelevanciaDecrementaPorPosicao()
    {
        // Arrange
        var service = CreateService();
        var request = new DicasRequest { Etapa = 5 };

        // Act
        var result = await service.ObterDicasAsync(request);

        // Assert
        if (result.Dicas.Count >= 2)
        {
            Assert.True(result.Dicas[0].Relevancia > result.Dicas[1].Relevancia);
        }
    }

    #endregion
}
