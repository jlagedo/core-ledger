namespace CoreLedger.Application.Assistente.DTOs;

public record DicasResponse
{
    public required IReadOnlyList<DicaDto> Dicas { get; init; }
    public string? CacheKey { get; init; }
    public bool TemMaisDicas { get; init; }
    public string Fonte { get; init; } = "static";
}
