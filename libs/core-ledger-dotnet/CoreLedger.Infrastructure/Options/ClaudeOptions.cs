namespace CoreLedger.Infrastructure.Options;

public class ClaudeOptions
{
    public const string Section = "Claude";

    /// <summary>
    /// Anthropic API key. Can also be set via ANTHROPIC_API_KEY environment variable.
    /// </summary>
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>
    /// Claude model to use. Default: claude-haiku-4-5-20251001 (fast, cost-effective).
    /// </summary>
    public string Model { get; set; } = "claude-haiku-4-5-20251001";

    /// <summary>
    /// Maximum tokens to generate in response. Default: 1024.
    /// </summary>
    public int MaxTokens { get; set; } = 1024;

    /// <summary>
    /// Temperature for response generation (0.0-1.0). Default: 0.7.
    /// </summary>
    public double Temperature { get; set; } = 0.7;

    /// <summary>
    /// HTTP request timeout in seconds. Default: 120 (2 minutes).
    /// LLM calls can take time, especially for larger contexts.
    /// </summary>
    public int TimeoutSeconds { get; set; } = 120;

    /// <summary>
    /// Maximum number of retries for rate limiting (HTTP 429). Default: 3.
    /// </summary>
    public int MaxRetries { get; set; } = 3;

    /// <summary>
    /// Enable prompt caching to reduce costs and latency. Default: true.
    /// Requires system prompts >= 1024 tokens (Haiku) or >= 2048 tokens (Sonnet/Opus).
    /// </summary>
    public bool EnablePromptCaching { get; set; } = true;
}
