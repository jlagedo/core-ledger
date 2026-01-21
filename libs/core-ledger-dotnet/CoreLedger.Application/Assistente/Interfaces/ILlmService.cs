namespace CoreLedger.Application.Assistente.Interfaces;

public interface ILlmService
{
    Task<LlmResponse> GenerateAsync(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default);

    Task<T?> GenerateStructuredAsync<T>(
        string systemPrompt,
        string userPrompt,
        LlmOptions? options = null,
        CancellationToken ct = default) where T : class;
}

public record LlmResponse(string Content, int InputTokens, int OutputTokens);

public record LlmOptions
{
    public double Temperature { get; init; } = 0.7;
    public int MaxTokens { get; init; } = 1024;
    public string? Model { get; init; }
}
