namespace CoreLedger.Domain.Assistente.ValueObjects;

public sealed record FonteDica
{
    public string Documento { get; init; }
    public string? Secao { get; init; }
    public DateOnly? DataAtualizacao { get; init; }

    private FonteDica(string documento, string? secao, DateOnly? dataAtualizacao)
    {
        Documento = documento;
        Secao = secao;
        DataAtualizacao = dataAtualizacao;
    }

    public static FonteDica Create(string documento, string? secao = null, DateOnly? dataAtualizacao = null)
    {
        if (string.IsNullOrWhiteSpace(documento))
        {
            throw new ArgumentException("Documento é obrigatório", nameof(documento));
        }

        return new FonteDica(documento, secao, dataAtualizacao);
    }
}
