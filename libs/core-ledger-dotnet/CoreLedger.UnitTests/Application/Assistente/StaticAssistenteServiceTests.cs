using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Services;
using Microsoft.Extensions.Logging;
using NSubstitute;
using Xunit;

namespace CoreLedger.UnitTests.Application.Assistente;

public class StaticAssistenteServiceTests
{
    private readonly ILogger<StaticAssistenteService> _logger;
    private readonly StaticAssistenteService _service;

    public StaticAssistenteServiceTests()
    {
        _logger = Substitute.For<ILogger<StaticAssistenteService>>();
        _service = new StaticAssistenteService(_logger);
    }

    #region ObterDicasAsync - Sucesso

    [Fact]
    public async Task ObterDicasAsync_ComEtapa5_RetornaDicasDeTaxas()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.All(result.Dicas, dica => Assert.StartsWith("tx-", dica.Id));
    }

    [Fact]
    public async Task ObterDicasAsync_ComEtapa1_RetornaDicasDeIdentificacao()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.Contains(result.Dicas, d => d.Id == "id-001");
        Assert.Contains(result.Dicas, d => d.Id == "id-002");
    }

    [Fact]
    public async Task ObterDicasAsync_ComCampoAtivo_FiltraApenasRelacionadas()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 5,
            ContextoFormulario = new Dictionary<string, object>
            {
                { "campoAtivo", "taxaPerformance" }
            }
        };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.All(result.Dicas, dica =>
        {
            Assert.NotNull(dica.CamposRelacionados);
            Assert.Contains("taxaPerformance", dica.CamposRelacionados, StringComparer.OrdinalIgnoreCase);
        });
    }

    [Fact]
    public async Task ObterDicasAsync_RetornaOrdenadoPorRelevanciaDecrescente()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        var relevanciaValues = result.Dicas.Select(d => d.Relevancia).ToList();
        var relevanciaOrdenada = relevanciaValues.OrderByDescending(r => r).ToList();
        Assert.Equal(relevanciaOrdenada, relevanciaValues);
    }

    #endregion

    #region ObterDicasAsync - Borda

    [Fact]
    public async Task ObterDicasAsync_ComEtapaDesconhecida_RetornaListaVazia()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 99 };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.Empty(result.Dicas);
    }

    [Fact]
    public async Task ObterDicasAsync_ComCampoAtivoInexistente_RetornaListaVazia()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 5,
            ContextoFormulario = new Dictionary<string, object>
            {
                { "campoAtivo", "campoQueNaoExiste" }
            }
        };

        // Act
        var result = await _service.ObterDicasAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.Empty(result.Dicas);
    }

    #endregion

    #region ObterDicasPorEtapaAsync - Sucesso

    [Fact]
    public async Task ObterDicasPorEtapaAsync_ComEtapa5_RetornaOrdenadoPorRelevancia()
    {
        // Arrange
        const int etapaId = 5;

        // Act
        var result = await _service.ObterDicasPorEtapaAsync(etapaId);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        var relevanciaValues = result.Dicas.Select(d => d.Relevancia).ToList();
        var relevanciaOrdenada = relevanciaValues.OrderByDescending(r => r).ToList();
        Assert.Equal(relevanciaOrdenada, relevanciaValues);
    }

    [Fact]
    public async Task ObterDicasPorEtapaAsync_ComEtapa1_RetornaDicas()
    {
        // Arrange
        const int etapaId = 1;

        // Act
        var result = await _service.ObterDicasPorEtapaAsync(etapaId);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
    }

    [Fact]
    public async Task ObterDicasPorEtapaAsync_IgnoraFiltrosDeTipoFundoEPublicoAlvo()
    {
        // Arrange
        const int etapaId = 5;
        const string tipoFundo = "FIA";
        const string publicoAlvo = "Geral";

        // Act
        var resultSemFiltros = await _service.ObterDicasPorEtapaAsync(etapaId);
        var resultComFiltros = await _service.ObterDicasPorEtapaAsync(etapaId, tipoFundo, publicoAlvo);

        // Assert
        Assert.Equal(resultSemFiltros.Dicas.Count, resultComFiltros.Dicas.Count);
    }

    #endregion

    #region ObterDicasPorEtapaAsync - Borda

    [Fact]
    public async Task ObterDicasPorEtapaAsync_ComEtapaDesconhecida_RetornaListaVazia()
    {
        // Arrange
        const int etapaId = 99;

        // Act
        var result = await _service.ObterDicasPorEtapaAsync(etapaId);

        // Assert
        Assert.NotNull(result);
        Assert.Empty(result.Dicas);
    }

    #endregion

    #region RegistrarFeedbackAsync

    [Fact]
    public async Task RegistrarFeedbackAsync_CompletaSemExcecao()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "tx-001",
            Util = true
        };

        // Act & Assert
        await _service.RegistrarFeedbackAsync(request);
        // Se chegou aqui sem exceção, o teste passou
    }

    [Fact]
    public async Task RegistrarFeedbackAsync_LogaFeedback()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "tx-001",
            Util = false
        };

        // Act
        await _service.RegistrarFeedbackAsync(request);

        // Assert
        _logger.Received(1).Log(
            LogLevel.Information,
            Arg.Any<EventId>(),
            Arg.Is<object>(o => o.ToString()!.Contains("tx-001")),
            Arg.Any<Exception>(),
            Arg.Any<Func<object, Exception?, string>>());
    }

    #endregion
}
