namespace CoreLedger.Application.Assistente.DTOs;

public record DicaDto
{
    public required string Id { get; init; }
    public required string Tipo { get; init; }
    public required string Titulo { get; init; }
    public required string Conteudo { get; init; }
    public FonteDicaDto? Fonte { get; init; }
    public required double Relevancia { get; init; }
    public IReadOnlyList<string>? CamposRelacionados { get; init; }
}

public record FonteDicaDto
{
    public required string Documento { get; init; }
    public string? Secao { get; init; }
    public string? DataAtualizacao { get; init; }
}
