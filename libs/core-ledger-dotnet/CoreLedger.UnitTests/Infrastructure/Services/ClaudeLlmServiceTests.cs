using System.Net;
using System.Text.Json;
using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Infrastructure.Options;
using CoreLedger.Infrastructure.Services;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NSubstitute;
using Xunit;

namespace CoreLedger.UnitTests.Infrastructure.Services;

public class ClaudeLlmServiceTests
{
    private readonly ILogger<ClaudeLlmService> _logger;

    public ClaudeLlmServiceTests()
    {
        _logger = Substitute.For<ILogger<ClaudeLlmService>>();
    }

    private static ClaudeOptions CreateOptions()
    {
        return new ClaudeOptions
        {
            ApiKey = "test-api-key",
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 1024,
            Temperature = 0.7,
            TimeoutSeconds = 30,
            MaxRetries = 2
        };
    }

    private ClaudeLlmService CreateService(HttpClient httpClient)
    {
        // Configure HttpClient like DependencyInjection does
        httpClient.BaseAddress = new Uri("https://api.anthropic.com/v1/messages");

        var options = Options.Create(CreateOptions());
        return new ClaudeLlmService(httpClient, options, _logger);
    }

    #region GenerateStructuredAsync - Parsing Válido

    [Fact]
    public async Task GenerateStructuredAsync_ComRespostaValida_ParseiaCorretamente()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "{\"dicas\": [{\"tipo\": \"sugestao\", \"titulo\": \"Dica 1\", \"conteudo\": \"Conteúdo\", \"fonte\": null}]}"
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "stop_reason": "end_turn",
                "usage": {
                    "input_tokens": 100,
                    "output_tokens": 50
                }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>("system", "user");

        // Assert
        Assert.NotNull(result);
        Assert.Single(result.Dicas);
        Assert.Equal("sugestao", result.Dicas[0].Tipo);
        Assert.Equal("Dica 1", result.Dicas[0].Titulo);
    }

    [Fact]
    public async Task GenerateStructuredAsync_ComPropriedadesCaseInsensitive_ParseiaCorretamente()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "{\"DICAS\": [{\"TIPO\": \"alerta\", \"TITULO\": \"Alerta\", \"CONTEUDO\": \"Atenção\", \"FONTE\": \"CVM\"}]}"
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "usage": { "input_tokens": 100, "output_tokens": 50 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>("system", "user");

        // Assert
        Assert.NotNull(result);
        Assert.Single(result.Dicas);
        Assert.Equal("alerta", result.Dicas[0].Tipo);
    }

    #endregion

    #region GenerateStructuredAsync - Parsing Inválido

    [Fact]
    public async Task GenerateStructuredAsync_ComRespostaInvalida_RetornaNull()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "Não consegui gerar JSON válido."
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "usage": { "input_tokens": 100, "output_tokens": 50 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>("system", "user");

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GenerateStructuredAsync_ComJsonMalformado_RetornaNull()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "{\"dicas\": [{\"tipo\": \"sugestao\""
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "usage": { "input_tokens": 100, "output_tokens": 50 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>("system", "user");

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GenerateStructuredAsync_ComParsingError_LogaErro()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "{json_invalido}"
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "usage": { "input_tokens": 100, "output_tokens": 50 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        await service.GenerateStructuredAsync<LlmDicasResponse>("system", "user");

        // Assert
        _logger.Received().Log(
            LogLevel.Error,
            Arg.Any<EventId>(),
            Arg.Any<object>(),
            Arg.Any<JsonException>(),
            Arg.Any<Func<object, Exception?, string>>());
    }

    #endregion

    #region GenerateAsync - Token Usage Logging

    [Fact]
    public async Task GenerateAsync_LogaTokenUsage()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [
                    {
                        "type": "text",
                        "text": "Resposta teste"
                    }
                ],
                "model": "claude-haiku-4-5-20251001",
                "usage": { "input_tokens": 150, "output_tokens": 75 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        // Act
        var result = await service.GenerateAsync("system", "user");

        // Assert
        Assert.Equal(150, result.InputTokens);
        Assert.Equal(75, result.OutputTokens);
        _logger.Received().Log(
            LogLevel.Information,
            Arg.Any<EventId>(),
            Arg.Is<object>(o => o.ToString()!.Contains("150") && o.ToString()!.Contains("75")),
            Arg.Any<Exception>(),
            Arg.Any<Func<object, Exception?, string>>());
    }

    #endregion

    #region LlmOptions

    [Fact]
    public async Task GenerateAsync_ComOptionsCustomizados_UsaValores()
    {
        // Arrange
        var responseJson = """
            {
                "id": "msg_123",
                "type": "message",
                "role": "assistant",
                "content": [{ "type": "text", "text": "ok" }],
                "model": "claude-opus-4-20250514",
                "usage": { "input_tokens": 10, "output_tokens": 5 }
            }
            """;

        var handler = new FakeHttpMessageHandler(HttpStatusCode.OK, responseJson);
        var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        var options = new LlmOptions
        {
            Model = "claude-opus-4-20250514",
            MaxTokens = 2048,
            Temperature = 0.5
        };

        // Act
        await service.GenerateAsync("system", "user", options);

        // Assert
        var requestBody = handler.LastRequestBody;
        Assert.Contains("claude-opus-4-20250514", requestBody);
        Assert.Contains("2048", requestBody);
    }

    #endregion

    #region Fake HttpMessageHandler

    private class FakeHttpMessageHandler : HttpMessageHandler
    {
        private readonly HttpStatusCode _statusCode;
        private readonly string _responseContent;
        private int _callCount;

        public string LastRequestBody { get; private set; } = string.Empty;
        public int CallCount => _callCount;

        public FakeHttpMessageHandler(HttpStatusCode statusCode, string responseContent)
        {
            _statusCode = statusCode;
            _responseContent = responseContent;
        }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            _callCount++;

            if (request.Content != null)
                LastRequestBody = await request.Content.ReadAsStringAsync(cancellationToken);

            return new HttpResponseMessage(_statusCode)
            {
                Content = new StringContent(_responseContent, System.Text.Encoding.UTF8, "application/json")
            };
        }
    }

    #endregion
}
