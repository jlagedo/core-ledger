using CoreLedger.Application.Assistente.Mappings;
using CoreLedger.Domain.Assistente.Entities;
using CoreLedger.Domain.Assistente.Enums;
using CoreLedger.Domain.Assistente.ValueObjects;
using Xunit;

namespace CoreLedger.UnitTests.Application.Assistente;

public class DicaMappingExtensionsTests
{
    [Fact]
    public void ToDto_ConverteEnumParaLowercase()
    {
        // Arrange
        var dica = Dica.Create("id-1", TipoDica.Referencia, "Título", "Conteúdo", 0.8);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.Equal("referencia", dto.Tipo);
    }

    [Theory]
    [InlineData(TipoDica.Referencia, "referencia")]
    [InlineData(TipoDica.Sugestao, "sugestao")]
    [InlineData(TipoDica.Alerta, "alerta")]
    [InlineData(TipoDica.Informacao, "informacao")]
    public void ToDto_ConverteTodasEnumsParaLowercase(TipoDica tipo, string esperado)
    {
        // Arrange
        var dica = Dica.Create("id-1", tipo, "Título", "Conteúdo", 0.8);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.Equal(esperado, dto.Tipo);
    }

    [Fact]
    public void ToDto_ConverteDataParaFormatoIso()
    {
        // Arrange
        var dataAtualizacao = new DateOnly(2024, 1, 15);
        var fonte = FonteDica.Create("Manual ANBIMA", "Seção 1", dataAtualizacao);
        var dica = Dica.Create("id-1", TipoDica.Referencia, "Título", "Conteúdo", 0.8, fonte);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.Equal("2024-01-15", dto.Fonte!.DataAtualizacao);
    }

    [Fact]
    public void ToDto_ComFonteNull_RetornaFonteNull()
    {
        // Arrange
        var dica = Dica.Create("id-1", TipoDica.Informacao, "Título", "Conteúdo", 0.5);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.Null(dto.Fonte);
    }

    [Fact]
    public void ToDto_MapeiaTodasPropriedades()
    {
        // Arrange
        var fonte = FonteDica.Create("Manual ANBIMA", "Seção 2.1");
        var dica = Dica.Create("dica-123", TipoDica.Sugestao, "Título Teste", "Conteúdo Teste", 0.95, fonte);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.Equal("dica-123", dto.Id);
        Assert.Equal("sugestao", dto.Tipo);
        Assert.Equal("Título Teste", dto.Titulo);
        Assert.Equal("Conteúdo Teste", dto.Conteudo);
        Assert.Equal(0.95, dto.Relevancia);
        Assert.NotNull(dto.Fonte);
        Assert.Equal("Manual ANBIMA", dto.Fonte.Documento);
        Assert.Equal("Seção 2.1", dto.Fonte.Secao);
    }

    [Fact]
    public void ToDto_ComFonteComData_MapeiaCorretamente()
    {
        // Arrange
        var dataAtualizacao = new DateOnly(2024, 3, 10);
        var fonte = FonteDica.Create("CVM 175", "Cap. III", dataAtualizacao);
        var dica = Dica.Create("id-1", TipoDica.Alerta, "Título", "Conteúdo", 0.7, fonte);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.NotNull(dto.Fonte);
        Assert.Equal("CVM 175", dto.Fonte.Documento);
        Assert.Equal("Cap. III", dto.Fonte.Secao);
        Assert.Equal("2024-03-10", dto.Fonte.DataAtualizacao);
    }

    [Fact]
    public void ToDto_ComFonteSemData_DataAtualizacaoNull()
    {
        // Arrange
        var fonte = FonteDica.Create("Manual", "Seção 1");
        var dica = Dica.Create("id-1", TipoDica.Informacao, "Título", "Conteúdo", 0.6, fonte);

        // Act
        var dto = dica.ToDto();

        // Assert
        Assert.NotNull(dto.Fonte);
        Assert.Null(dto.Fonte.DataAtualizacao);
    }

    [Fact]
    public void ToDtos_MapeiaListaVazia()
    {
        // Arrange
        var dicas = new List<Dica>();

        // Act
        var dtos = dicas.ToDtos();

        // Assert
        Assert.Empty(dtos);
    }

    [Fact]
    public void ToDtos_MapeiaListaComUmItem()
    {
        // Arrange
        var dicas = new List<Dica>
        {
            Dica.Create("id-1", TipoDica.Referencia, "Título 1", "Conteúdo 1", 0.8)
        };

        // Act
        var dtos = dicas.ToDtos();

        // Assert
        Assert.Single(dtos);
        Assert.Equal("id-1", dtos[0].Id);
        Assert.Equal("referencia", dtos[0].Tipo);
    }

    [Fact]
    public void ToDtos_MapeiaListaComMultiplosItens()
    {
        // Arrange
        var dicas = new List<Dica>
        {
            Dica.Create("id-1", TipoDica.Referencia, "Título 1", "Conteúdo 1", 0.8),
            Dica.Create("id-2", TipoDica.Sugestao, "Título 2", "Conteúdo 2", 0.9),
            Dica.Create("id-3", TipoDica.Alerta, "Título 3", "Conteúdo 3", 0.7)
        };

        // Act
        var dtos = dicas.ToDtos();

        // Assert
        Assert.Equal(3, dtos.Count);
        Assert.Equal("id-1", dtos[0].Id);
        Assert.Equal("referencia", dtos[0].Tipo);
        Assert.Equal("id-2", dtos[1].Id);
        Assert.Equal("sugestao", dtos[1].Tipo);
        Assert.Equal("id-3", dtos[2].Id);
        Assert.Equal("alerta", dtos[2].Tipo);
    }

    [Fact]
    public void ToDtos_RetornaReadOnlyList()
    {
        // Arrange
        var dicas = new List<Dica>
        {
            Dica.Create("id-1", TipoDica.Informacao, "Título", "Conteúdo", 0.5)
        };

        // Act
        var dtos = dicas.ToDtos();

        // Assert
        Assert.IsAssignableFrom<IReadOnlyList<CoreLedger.Application.Assistente.DTOs.DicaDto>>(dtos);
    }
}
