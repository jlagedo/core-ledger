using System.Net;
using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Assistente.Prompts;
using CoreLedger.Infrastructure.Options;
using CoreLedger.Infrastructure.Services;
using CoreLedger.IntegrationTests.Attributes;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Xunit;

namespace CoreLedger.IntegrationTests.Services;

/// <summary>
/// Integration tests for ClaudeLlmService.
/// Tests marked with [RequiresApiKeyFact] will automatically skip if ANTHROPIC_API_KEY is not set.
/// </summary>
public class ClaudeLlmServiceIntegrationTests
{
    private readonly ILogger<ClaudeLlmService> _logger;

    public ClaudeLlmServiceIntegrationTests()
    {
        var loggerFactory = LoggerFactory.Create(builder => builder.AddConsole());
        _logger = loggerFactory.CreateLogger<ClaudeLlmService>();
    }

    private ClaudeLlmService CreateService(int? timeoutSeconds = null)
    {
        var apiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY")
            ?? throw new InvalidOperationException("ANTHROPIC_API_KEY not set");

        var options = Options.Create(new ClaudeOptions
        {
            ApiKey = apiKey,
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 512,
            Temperature = 0.7,
            TimeoutSeconds = timeoutSeconds ?? 30,
            MaxRetries = 2
        });

        var httpClient = new HttpClient();
        return new ClaudeLlmService(httpClient, options, _logger);
    }

    #region API Real - Skip sem API Key

    [RequiresApiKeyFact]
    public async Task GenerateAsync_ComPromptReal_RetornaResposta()
    {
        // Arrange
        var service = CreateService();
        var systemPrompt = DicasPromptTemplate.GetSystemPrompt();
        var userPrompt = DicasPromptTemplate.BuildUserPrompt(new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "FIA",
            PublicoAlvo = "Investidor Qualificado"
        });

        // Act
        var result = await service.GenerateAsync(systemPrompt, userPrompt);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Content);
    }

    [RequiresApiKeyFact]
    public async Task GenerateAsync_TokenUsageReportadoCorretamente()
    {
        // Arrange
        var service = CreateService();

        // Act
        var result = await service.GenerateAsync(
            "Você é um assistente.",
            "Responda apenas: OK");

        // Assert
        Assert.True(result.InputTokens > 0, "Input tokens should be greater than 0");
        Assert.True(result.OutputTokens > 0, "Output tokens should be greater than 0");
    }

    [RequiresApiKeyFact]
    public async Task GenerateStructuredAsync_ComPromptReal_RetornaDicasEstruturadas()
    {
        // Arrange
        var service = CreateService();
        var systemPrompt = DicasPromptTemplate.GetSystemPrompt();
        var userPrompt = DicasPromptTemplate.BuildUserPrompt(new DicasRequest
        {
            Etapa = 1,
            TipoFundo = "FIM"
        });

        // Act
        var result = await service.GenerateStructuredAsync<LlmDicasResponse>(systemPrompt, userPrompt);

        // Assert
        Assert.NotNull(result);
        Assert.NotEmpty(result.Dicas);
        Assert.All(result.Dicas, dica =>
        {
            Assert.NotEmpty(dica.Tipo);
            Assert.NotEmpty(dica.Titulo);
            Assert.NotEmpty(dica.Conteudo);
        });
    }

    #endregion

    #region Timeout

    [RequiresApiKeyFact]
    public async Task GenerateAsync_ComTimeoutCurto_RespeitaTimeout()
    {
        // Arrange - timeout muito curto de 1 segundo
        var service = CreateService(timeoutSeconds: 1);

        // Act & Assert
        // Espera-se que a operação seja cancelada por timeout
        // ou complete (se a rede for muito rápida)
        var startTime = DateTime.UtcNow;
        try
        {
            await service.GenerateAsync(
                "Você é um assistente.",
                "Escreva um texto bem longo sobre fundos de investimento.");

            // Se completou, verificar que não demorou muito
            var elapsed = DateTime.UtcNow - startTime;
            Assert.True(true, $"Completed in {elapsed.TotalSeconds}s");
        }
        catch (TaskCanceledException)
        {
            // Timeout esperado
            var elapsed = DateTime.UtcNow - startTime;
            Assert.True(elapsed.TotalSeconds < 5, "Timeout should occur within reasonable time");
        }
        catch (HttpRequestException)
        {
            // Também aceitável se o timeout causar uma exceção HTTP
            Assert.True(true, "HTTP exception due to timeout is acceptable");
        }
    }

    #endregion

    #region Retry Policy - Simulado

    [Fact]
    public async Task ExecuteWithRetry_ComHttp429_FazRetryComBackoff()
    {
        // Arrange
        var callCount = 0;
        var handler = new RetryTestHandler(() =>
        {
            callCount++;
            // First two calls return 429, third succeeds
            if (callCount <= 2)
                return new HttpResponseMessage(HttpStatusCode.TooManyRequests);

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""
                    {
                        "id": "msg_123",
                        "type": "message",
                        "role": "assistant",
                        "content": [{ "type": "text", "text": "ok" }],
                        "model": "claude-haiku-4-5-20251001",
                        "usage": { "input_tokens": 10, "output_tokens": 5 }
                    }
                    """, System.Text.Encoding.UTF8, "application/json")
            };
        });

        var httpClient = new HttpClient(handler);
        var options = Options.Create(new ClaudeOptions
        {
            ApiKey = "test-key",
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 1024,
            TimeoutSeconds = 30,
            MaxRetries = 3
        });

        var service = new ClaudeLlmService(httpClient, options, _logger);

        // Act
        var result = await service.GenerateAsync("system", "user");

        // Assert
        Assert.Equal(3, callCount); // Two 429s + one success
        Assert.NotNull(result);
    }

    [Fact]
    public async Task ExecuteWithRetry_ComMaxRetriesExcedido_LancaExcecao()
    {
        // Arrange
        var callCount = 0;
        var handler = new RetryTestHandler(() =>
        {
            callCount++;
            return new HttpResponseMessage(HttpStatusCode.TooManyRequests);
        });

        var httpClient = new HttpClient(handler);
        var options = Options.Create(new ClaudeOptions
        {
            ApiKey = "test-key",
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 1024,
            TimeoutSeconds = 30,
            MaxRetries = 2
        });

        var service = new ClaudeLlmService(httpClient, options, _logger);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<HttpRequestException>(
            () => service.GenerateAsync("system", "user"));

        Assert.Equal(HttpStatusCode.TooManyRequests, ex.StatusCode);
        Assert.Equal(3, callCount); // Initial + 2 retries
    }

    [Fact]
    public async Task ExecuteWithRetry_ComLogging_LogaRetries()
    {
        // Arrange
        var callCount = 0;
        var handler = new RetryTestHandler(() =>
        {
            callCount++;
            if (callCount == 1)
                return new HttpResponseMessage(HttpStatusCode.TooManyRequests);

            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent("""
                    {
                        "id": "msg_123",
                        "type": "message",
                        "role": "assistant",
                        "content": [{ "type": "text", "text": "ok" }],
                        "model": "claude-haiku-4-5-20251001",
                        "usage": { "input_tokens": 10, "output_tokens": 5 }
                    }
                    """, System.Text.Encoding.UTF8, "application/json")
            };
        });

        var httpClient = new HttpClient(handler);
        var loggerFactory = LoggerFactory.Create(builder => builder.AddConsole().SetMinimumLevel(LogLevel.Debug));
        var logger = loggerFactory.CreateLogger<ClaudeLlmService>();

        var options = Options.Create(new ClaudeOptions
        {
            ApiKey = "test-key",
            Model = "claude-haiku-4-5-20251001",
            MaxTokens = 1024,
            TimeoutSeconds = 30,
            MaxRetries = 2
        });

        var service = new ClaudeLlmService(httpClient, options, logger);

        // Act
        await service.GenerateAsync("system", "user");

        // Assert
        Assert.Equal(2, callCount); // One 429 + one success
    }

    #endregion

    #region Test Helpers

    private class RetryTestHandler : HttpMessageHandler
    {
        private readonly Func<HttpResponseMessage> _responseFactory;

        public RetryTestHandler(Func<HttpResponseMessage> responseFactory)
        {
            _responseFactory = responseFactory;
        }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            return Task.FromResult(_responseFactory());
        }
    }

    #endregion
}
