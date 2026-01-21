namespace CoreLedger.Application.Assistente.DTOs;

public record LlmDicasResponse
{
    public required IReadOnlyList<LlmDica> Dicas { get; init; }
}

public record LlmDica
{
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public string? Fonte { get; init; }
}
