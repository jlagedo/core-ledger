using CoreLedger.Domain.Assistente.Enums;
using CoreLedger.Domain.Assistente.ValueObjects;

namespace CoreLedger.Domain.Assistente.Entities;

public class Dica
{
    public string Id { get; private set; }
    public TipoDica Tipo { get; private set; }
    public string Titulo { get; private set; }
    public string Conteudo { get; private set; }
    public FonteDica? Fonte { get; private set; }
    public double Relevancia { get; private set; }

    private Dica(string id, TipoDica tipo, string titulo, string conteudo, double relevancia, FonteDica? fonte)
    {
        Id = id;
        Tipo = tipo;
        Titulo = titulo;
        Conteudo = conteudo;
        Relevancia = relevancia;
        Fonte = fonte;
    }

    public static Dica Create(string id, TipoDica tipo, string titulo, string conteudo, double relevancia, FonteDica? fonte = null)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            throw new ArgumentException("Id é obrigatório", nameof(id));
        }

        if (string.IsNullOrWhiteSpace(titulo))
        {
            throw new ArgumentException("Título é obrigatório", nameof(titulo));
        }

        if (string.IsNullOrWhiteSpace(conteudo))
        {
            throw new ArgumentException("Conteúdo é obrigatório", nameof(conteudo));
        }

        if (relevancia < 0 || relevancia > 1)
        {
            throw new ArgumentOutOfRangeException(nameof(relevancia), "Relevância deve estar entre 0 e 1");
        }

        return new Dica(id, tipo, titulo, conteudo, relevancia, fonte);
    }
}
