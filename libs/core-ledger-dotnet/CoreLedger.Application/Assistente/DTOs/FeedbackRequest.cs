namespace CoreLedger.Application.Assistente.DTOs;

public record FeedbackRequest
{
    public required string DicaId { get; init; }
    public required bool Util { get; init; }
    public FeedbackContextoDto? Contexto { get; init; }
}

public record FeedbackContextoDto
{
    public int? Etapa { get; init; }
    public string? TipoFundo { get; init; }
}
