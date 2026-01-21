using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Domain.Assistente.Entities;
using CoreLedger.Domain.Assistente.ValueObjects;

namespace CoreLedger.Application.Assistente.Mappings;

public static class DicaMappingExtensions
{
    public static DicaDto ToDto(this Dica dica)
    {
        return new DicaDto
        {
            Id = dica.Id,
            Tipo = dica.Tipo.ToString().ToLowerInvariant(),
            Titulo = dica.Titulo,
            Conteudo = dica.Conteudo,
            Relevancia = dica.Relevancia,
            Fonte = dica.Fonte?.ToDto()
        };
    }

    public static IReadOnlyList<DicaDto> ToDtos(this IEnumerable<Dica> dicas)
    {
        return dicas.Select(d => d.ToDto()).ToList().AsReadOnly();
    }

    private static FonteDicaDto ToDto(this FonteDica fonte)
    {
        return new FonteDicaDto
        {
            Documento = fonte.Documento,
            Secao = fonte.Secao,
            DataAtualizacao = fonte.DataAtualizacao?.ToString("yyyy-MM-dd")
        };
    }
}
