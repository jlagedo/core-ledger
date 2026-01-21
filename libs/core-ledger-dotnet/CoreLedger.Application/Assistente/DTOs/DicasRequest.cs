namespace CoreLedger.Application.Assistente.DTOs;

public record DicasRequest
{
    public required int Etapa { get; init; }
    public string? TipoFundo { get; init; }
    public string? ClassificacaoCvm { get; init; }
    public string? PublicoAlvo { get; init; }
    public Dictionary<string, object>? ContextoFormulario { get; init; }
    public IReadOnlyList<string>? HistoricoInteracao { get; init; }
}
