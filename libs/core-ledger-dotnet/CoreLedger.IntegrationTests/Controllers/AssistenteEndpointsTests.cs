using System.Net;
using System.Net.Http.Json;
using CoreLedger.Application.Assistente.DTOs;
using Xunit;

namespace CoreLedger.IntegrationTests.Controllers;

public class AssistenteEndpointsTests : IClassFixture<WebApplicationFactoryFixture>
{
    private readonly HttpClient _client;

    public AssistenteEndpointsTests(WebApplicationFactoryFixture factory)
    {
        _client = factory.HttpClient;
    }

    #region POST /api/v1/assistente/dicas - Validações

    [Fact]
    public async Task ObterDicas_ComEtapaZero_Retorna400()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 0 };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/dicas", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorMessage = await response.Content.ReadAsStringAsync();
        Assert.Contains("Etapa deve estar entre 1 e 8", errorMessage);
    }

    [Fact]
    public async Task ObterDicas_ComEtapaDez_Retorna400()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 10 };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/dicas", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorMessage = await response.Content.ReadAsStringAsync();
        Assert.Contains("Etapa deve estar entre 1 e 8", errorMessage);
    }

    #endregion

    #region POST /api/v1/assistente/dicas - Sucesso

    [Fact]
    public async Task ObterDicas_ComPayloadValido_Retorna200ComDicasResponse()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 5 };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/dicas", request);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<DicasResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.Dicas);
    }

    #endregion

    #region GET /api/v1/assistente/dicas/etapa/{etapaId} - Validações

    [Theory]
    [InlineData(0)]
    [InlineData(10)]
    [InlineData(-1)]
    public async Task ObterDicasPorEtapa_ComEtapaIdInvalido_Retorna400(int etapaId)
    {
        // Act
        var response = await _client.GetAsync($"/api/v1/assistente/dicas/etapa/{etapaId}");

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorMessage = await response.Content.ReadAsStringAsync();
        Assert.Contains("Etapa deve estar entre 1 e 8", errorMessage);
    }

    #endregion

    #region GET /api/v1/assistente/dicas/etapa/{etapaId} - Sucesso

    [Theory]
    [InlineData(1)]
    [InlineData(5)]
    [InlineData(8)]
    public async Task ObterDicasPorEtapa_ComEtapaIdValido_Retorna200ComDicasResponse(int etapaId)
    {
        // Act
        var response = await _client.GetAsync($"/api/v1/assistente/dicas/etapa/{etapaId}");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<DicasResponse>();
        Assert.NotNull(result);
        Assert.NotNull(result.Dicas);
    }

    [Fact]
    public async Task ObterDicasPorEtapa_Etapa5_RetornaJsonValido()
    {
        // Act
        var response = await _client.GetAsync("/api/v1/assistente/dicas/etapa/5");

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<DicasResponse>();
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.All(result.Dicas, dica =>
        {
            Assert.NotNull(dica.Id);
            Assert.NotNull(dica.Tipo);
            Assert.NotNull(dica.Titulo);
            Assert.NotNull(dica.Conteudo);
            Assert.True(dica.Relevancia > 0);
        });
    }

    #endregion

    #region POST /api/v1/assistente/feedback - Validações

    [Fact]
    public async Task RegistrarFeedback_ComDicaIdVazio_Retorna400()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "",
            Util = true
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/feedback", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorMessage = await response.Content.ReadAsStringAsync();
        Assert.Contains("DicaId é obrigatório", errorMessage);
    }

    [Fact]
    public async Task RegistrarFeedback_ComDicaIdWhitespace_Retorna400()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "   ",
            Util = true
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/feedback", request);

        // Assert
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorMessage = await response.Content.ReadAsStringAsync();
        Assert.Contains("DicaId é obrigatório", errorMessage);
    }

    #endregion

    #region POST /api/v1/assistente/feedback - Sucesso

    [Fact]
    public async Task RegistrarFeedback_ComPayloadValido_Retorna204()
    {
        // Arrange
        var request = new FeedbackRequest
        {
            DicaId = "tx-001",
            Util = true
        };

        // Act
        var response = await _client.PostAsJsonAsync("/api/v1/assistente/feedback", request);

        // Assert
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    #endregion
}
