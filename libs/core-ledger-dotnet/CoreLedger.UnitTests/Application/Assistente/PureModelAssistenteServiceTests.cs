using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Assistente.Options;
using CoreLedger.Application.Assistente.Services;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NSubstitute;
using NSubstitute.ExceptionExtensions;
using Xunit;

namespace CoreLedger.UnitTests.Application.Assistente;

public class PureModelAssistenteServiceTests
{
    private readonly ILlmService _llmService;
    private readonly StaticAssistenteService _staticService;
    private readonly IOptions<PureModelOptions> _options;
    private readonly ILogger<PureModelAssistenteService> _logger;
    private readonly PureModelAssistenteService _service;

    public PureModelAssistenteServiceTests()
    {
        _llmService = Substitute.For<ILlmService>();
        _staticService = new StaticAssistenteService(Substitute.For<ILogger<StaticAssistenteService>>());
        _options = Options.Create(new PureModelOptions
        {
            Enabled = true,
            Temperature = 0.7,
            MaxTokens = 1024,
            MaxDicas = 3
        });
        _logger = Substitute.For<ILogger<PureModelAssistenteService>>();
        _service = new PureModelAssistenteService(_llmService, _staticService, _options, _logger);
    }

    #region Sucesso - LLM retorna resposta válida

    [Fact]
    public async Task ObterDicasAsync_ComRespostaValidaLlm_RetornaDicasMapeadas()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new()
                {
                    Tipo = "sugestao",
                    Titulo = "Dica 1",
                    Conteudo = "Conteúdo 1",
                    Fonte = "CVM 175, Art. 1"
                },
                new()
                {
                    Tipo = "alerta",
                    Titulo = "Dica 2",
                    Conteudo = "Conteúdo 2",
                    Fonte = null
                }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result.Dicas.Count);
        Assert.Equal("claude", result.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_DicasMapeadasTemIdsUnicos()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = "sugestao", Titulo = "Dica 1", Conteudo = "Conteúdo 1" },
                new() { Tipo = "alerta", Titulo = "Dica 2", Conteudo = "Conteúdo 2" },
                new() { Tipo = "informacao", Titulo = "Dica 3", Conteudo = "Conteúdo 3" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal("llm-5-000", result.Dicas[0].Id);
        Assert.Equal("llm-5-001", result.Dicas[1].Id);
        Assert.Equal("llm-5-002", result.Dicas[2].Id);
    }

    [Fact]
    public async Task ObterDicasAsync_RelevanciaCalculadaPorPosicao()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = "sugestao", Titulo = "Dica 1", Conteudo = "Conteúdo 1" },
                new() { Tipo = "alerta", Titulo = "Dica 2", Conteudo = "Conteúdo 2" },
                new() { Tipo = "informacao", Titulo = "Dica 3", Conteudo = "Conteúdo 3" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(0.90, result.Dicas[0].Relevancia);
        Assert.Equal(0.85, result.Dicas[1].Relevancia);
        Assert.Equal(0.80, result.Dicas[2].Relevancia);
    }

    [Fact]
    public async Task ObterDicasAsync_FonteDefinidaComoClaude()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = "sugestao", Titulo = "Dica 1", Conteudo = "Conteúdo 1" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal("claude", result.Fonte);
    }

    #endregion

    #region Fallback - LLM falha

    [Fact]
    public async Task ObterDicasAsync_LlmLancaHttpRequestException_UsaServicoEstatico()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .ThrowsAsync(new HttpRequestException("API error"));

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("static", result.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_LlmRetornaNull_UsaServicoEstatico()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns((LlmDicasResponse?)null);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("static", result.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_LlmRetornaArrayVazio_UsaServicoEstatico()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(new LlmDicasResponse { Dicas = new List<LlmDica>() });

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Equal("static", result.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_FonteDefinidaComoStaticAposFallback()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .ThrowsAsync(new Exception("Any error"));

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal("static", result.Fonte);
    }

    [Fact]
    public async Task ObterDicasAsync_DicasEstaticasRetornadasEmTodosOsCenariosDeErro()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .ThrowsAsync(new InvalidOperationException("Unexpected error"));

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.All(result.Dicas, d => Assert.StartsWith("tx-", d.Id));
    }

    #endregion

    #region Normalização de Tipos

    [Theory]
    [InlineData("referência", "referencia")]
    [InlineData("referencia", "referencia")]
    public async Task ObterDicasAsync_NormalizaTipoReferencia(string input, string expected)
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = input, Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(expected, result.Dicas[0].Tipo);
    }

    [Theory]
    [InlineData("sugestão", "sugestao")]
    [InlineData("sugestao", "sugestao")]
    public async Task ObterDicasAsync_NormalizaTipoSugestao(string input, string expected)
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = input, Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(expected, result.Dicas[0].Tipo);
    }

    [Theory]
    [InlineData("informação", "informacao")]
    [InlineData("informacao", "informacao")]
    public async Task ObterDicasAsync_NormalizaTipoInformacao(string input, string expected)
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = input, Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(expected, result.Dicas[0].Tipo);
    }

    [Theory]
    [InlineData("ALERTA", "alerta")]
    [InlineData("Alerta", "alerta")]
    [InlineData("alerta", "alerta")]
    public async Task ObterDicasAsync_NormalizaTipoAlertaCaseInsensitive(string input, string expected)
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = input, Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(expected, result.Dicas[0].Tipo);
    }

    [Theory]
    [InlineData("unknown")]
    [InlineData("random")]
    [InlineData("")]
    [InlineData("dica")]
    public async Task ObterDicasAsync_TipoDesconhecidoRetornaInformacao(string input)
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = input, Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal("informacao", result.Dicas[0].Tipo);
    }

    #endregion

    #region Opções LLM

    [Fact]
    public async Task ObterDicasAsync_UsaTemperatureDeOptions()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        LlmOptions? capturedOptions = null;

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Do<LlmOptions>(o => capturedOptions = o),
                Arg.Any<CancellationToken>())
            .Returns(new LlmDicasResponse { Dicas = new List<LlmDica>() });

        // Act
        await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(capturedOptions);
        Assert.Equal(0.7, capturedOptions.Temperature);
    }

    [Fact]
    public async Task ObterDicasAsync_UsaMaxTokensDeOptions()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        LlmOptions? capturedOptions = null;

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Do<LlmOptions>(o => capturedOptions = o),
                Arg.Any<CancellationToken>())
            .Returns(new LlmDicasResponse { Dicas = new List<LlmDica>() });

        // Act
        await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(capturedOptions);
        Assert.Equal(1024, capturedOptions.MaxTokens);
    }

    #endregion

    #region ObterDicasPorEtapaAsync

    [Fact]
    public async Task ObterDicasPorEtapaAsync_DelegaParaObterDicasAsync()
    {
        // Arrange
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = "sugestao", Titulo = "Dica", Conteudo = "Conteúdo" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasPorEtapaAsync(5, "FIA", "Investidor Qualificado");

        // Assert
        Assert.NotNull(result);
        Assert.Equal("claude", result.Fonte);
    }

    #endregion

    #region RegistrarFeedbackAsync

    [Fact]
    public async Task RegistrarFeedbackAsync_DelegaParaStaticService()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "llm-5-000",
            Util = true
        };

        // Act & Assert (não deve lançar exceção)
        await _service.RegistrarFeedbackAsync(request);
    }

    #endregion

    #region MaxDicas

    [Fact]
    public async Task ObterDicasAsync_LimitaDicasAoMaxDicas()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };
        var llmResponse = new LlmDicasResponse
        {
            Dicas = new List<LlmDica>
            {
                new() { Tipo = "sugestao", Titulo = "Dica 1", Conteudo = "Conteúdo 1" },
                new() { Tipo = "alerta", Titulo = "Dica 2", Conteudo = "Conteúdo 2" },
                new() { Tipo = "informacao", Titulo = "Dica 3", Conteudo = "Conteúdo 3" },
                new() { Tipo = "referencia", Titulo = "Dica 4", Conteudo = "Conteúdo 4" },
                new() { Tipo = "sugestao", Titulo = "Dica 5", Conteudo = "Conteúdo 5" }
            }
        };

        _llmService.GenerateStructuredAsync<LlmDicasResponse>(
                Arg.Any<string>(),
                Arg.Any<string>(),
                Arg.Any<LlmOptions>(),
                Arg.Any<CancellationToken>())
            .Returns(llmResponse);

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.Equal(3, result.Dicas.Count);
        Assert.True(result.TemMaisDicas);
    }

    #endregion
}
