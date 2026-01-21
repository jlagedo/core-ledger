using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace CoreLedger.Infrastructure.Services;

public partial class ClaudeLlmService : ILlmService
{
    private const string ApiUrl = "https://api.anthropic.com/v1/messages";
    private const string ApiVersion = "2023-06-01";

    private readonly HttpClient _httpClient;
    private readonly ClaudeOptions _options;
    private readonly ILogger<ClaudeLlmService> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public ClaudeLlmService(
        HttpClient httpClient,
        IOptions<ClaudeOptions> options,
        ILogger<ClaudeLlmService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;

        ConfigureHttpClient();
    }

    private void ConfigureHttpClient()
    {
        _httpClient.BaseAddress = new Uri(ApiUrl);
        _httpClient.DefaultRequestHeaders.Add("x-api-key", _options.ApiKey);
        _httpClient.DefaultRequestHeaders.Add("anthropic-version", ApiVersion);
        _httpClient.Timeout = TimeSpan.FromSeconds(_options.TimeoutSeconds);
    }

    public async Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default)
    {
        var request = BuildRequest(systemPrompt, userPrompt, options);

        var response = await ExecuteWithRetryAsync(request, ct);

        var content = response.Content
            .Where(c => c.Type == "text")
            .Select(c => c.Text)
            .FirstOrDefault() ?? string.Empty;

        _logger.LogInformation(
            "Claude API response - Input tokens: {InputTokens}, Output tokens: {OutputTokens}",
            response.Usage.InputTokens,
            response.Usage.OutputTokens);

        return new LlmResponse(content, response.Usage.InputTokens, response.Usage.OutputTokens);
    }

    public async Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class
    {
        var response = await GenerateAsync(systemPrompt, userPrompt, options, ct);

        var json = ExtractJson(response.Content);

        if (string.IsNullOrEmpty(json))
        {
            _logger.LogWarning("Failed to extract JSON from response: {Content}", response.Content);
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(json, JsonOptions);
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to parse JSON response: {Json}", json);
            return null;
        }
    }

    private ClaudeRequest BuildRequest(string systemPrompt, string userPrompt, LlmOptions? options)
    {
        return new ClaudeRequest
        {
            Model = options?.Model ?? _options.Model,
            MaxTokens = options?.MaxTokens ?? _options.MaxTokens,
            System = systemPrompt,
            Messages =
            [
                new ClaudeMessage
                {
                    Role = "user",
                    Content = userPrompt
                }
            ]
        };
    }

    private async Task<ClaudeResponse> ExecuteWithRetryAsync(ClaudeRequest request, CancellationToken ct)
    {
        var attempt = 0;
        var maxRetries = _options.MaxRetries;

        while (true)
        {
            attempt++;

            try
            {
                var httpResponse = await _httpClient.PostAsJsonAsync(ApiUrl, request, JsonOptions, ct);

                if (httpResponse.StatusCode == HttpStatusCode.TooManyRequests)
                {
                    if (attempt > maxRetries)
                    {
                        _logger.LogError("Max retries ({MaxRetries}) exceeded for rate limiting", maxRetries);
                        throw new HttpRequestException("Max retries exceeded for rate limiting", null, HttpStatusCode.TooManyRequests);
                    }

                    var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                    _logger.LogWarning(
                        "Rate limited (HTTP 429), retry {Attempt}/{MaxRetries} after {Delay}s",
                        attempt, maxRetries, delay.TotalSeconds);

                    await Task.Delay(delay, ct);
                    continue;
                }

                httpResponse.EnsureSuccessStatusCode();

                var response = await httpResponse.Content.ReadFromJsonAsync<ClaudeResponse>(JsonOptions, ct);

                if (response is null)
                    throw new InvalidOperationException("Failed to deserialize Claude API response");

                return response;
            }
            catch (HttpRequestException ex) when (ex.StatusCode == HttpStatusCode.TooManyRequests)
            {
                throw; // Already handled above, re-throw if we get here after max retries
            }
        }
    }

    internal static string ExtractJson(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            return string.Empty;

        // Strategy 1: Extract from markdown code block
        var codeBlockMatch = MarkdownCodeBlockRegex().Match(content);
        if (codeBlockMatch.Success)
            return codeBlockMatch.Groups[1].Value.Trim();

        // Strategy 2: Find JSON object or array in text
        var trimmed = content.Trim();

        // Check if it's pure JSON (starts with { or [)
        if ((trimmed.StartsWith('{') && trimmed.EndsWith('}')) ||
            (trimmed.StartsWith('[') && trimmed.EndsWith(']')))
        {
            return trimmed;
        }

        // Strategy 3: Extract JSON from mixed text
        var firstBrace = content.IndexOf('{');
        var firstBracket = content.IndexOf('[');

        int start;
        char openChar;
        char closeChar;

        if (firstBrace >= 0 && (firstBracket < 0 || firstBrace < firstBracket))
        {
            start = firstBrace;
            openChar = '{';
            closeChar = '}';
        }
        else if (firstBracket >= 0)
        {
            start = firstBracket;
            openChar = '[';
            closeChar = ']';
        }
        else
        {
            return string.Empty;
        }

        // Find matching closing bracket/brace
        var depth = 0;
        var inString = false;
        var escape = false;

        for (var i = start; i < content.Length; i++)
        {
            var c = content[i];

            if (escape)
            {
                escape = false;
                continue;
            }

            if (c == '\\' && inString)
            {
                escape = true;
                continue;
            }

            if (c == '"')
            {
                inString = !inString;
                continue;
            }

            if (inString) continue;

            if (c == openChar)
                depth++;
            else if (c == closeChar)
            {
                depth--;
                if (depth == 0)
                    return content[start..(i + 1)];
            }
        }

        return string.Empty;
    }

    [GeneratedRegex(@"```(?:json)?\s*([\s\S]*?)```", RegexOptions.Multiline)]
    private static partial Regex MarkdownCodeBlockRegex();

    #region Claude API DTOs

    private sealed class ClaudeRequest
    {
        [JsonPropertyName("model")]
        public required string Model { get; init; }

        [JsonPropertyName("max_tokens")]
        public required int MaxTokens { get; init; }

        [JsonPropertyName("system")]
        public string? System { get; init; }

        [JsonPropertyName("messages")]
        public required List<ClaudeMessage> Messages { get; init; }
    }

    private sealed class ClaudeMessage
    {
        [JsonPropertyName("role")]
        public required string Role { get; init; }

        [JsonPropertyName("content")]
        public required string Content { get; init; }
    }

    private sealed class ClaudeResponse
    {
        [JsonPropertyName("id")]
        public string Id { get; init; } = string.Empty;

        [JsonPropertyName("type")]
        public string Type { get; init; } = string.Empty;

        [JsonPropertyName("role")]
        public string Role { get; init; } = string.Empty;

        [JsonPropertyName("content")]
        public List<ClaudeContentBlock> Content { get; init; } = [];

        [JsonPropertyName("model")]
        public string Model { get; init; } = string.Empty;

        [JsonPropertyName("stop_reason")]
        public string? StopReason { get; init; }

        [JsonPropertyName("usage")]
        public ClaudeUsage Usage { get; init; } = new();
    }

    private sealed class ClaudeContentBlock
    {
        [JsonPropertyName("type")]
        public string Type { get; init; } = string.Empty;

        [JsonPropertyName("text")]
        public string Text { get; init; } = string.Empty;
    }

    private sealed class ClaudeUsage
    {
        [JsonPropertyName("input_tokens")]
        public int InputTokens { get; init; }

        [JsonPropertyName("output_tokens")]
        public int OutputTokens { get; init; }
    }

    #endregion
}
