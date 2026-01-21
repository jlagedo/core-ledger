using CoreLedger.Domain.Assistente.Entities;
using CoreLedger.Domain.Assistente.Enums;
using CoreLedger.Domain.Assistente.ValueObjects;
using Xunit;

namespace CoreLedger.UnitTests.Domain.Assistente;

public class DicaTests
{
    [Fact]
    public void Create_ComCamposValidos_RetornaInstanciaCorreta()
    {
        // Arrange
        var id = "dica-1";
        var tipo = TipoDica.Sugestao;
        var titulo = "Título da dica";
        var conteudo = "Conteúdo da dica";
        var relevancia = 0.85;
        var fonte = FonteDica.Create("Manual ANBIMA");

        // Act
        var dica = Dica.Create(id, tipo, titulo, conteudo, relevancia, fonte);

        // Assert
        Assert.Equal(id, dica.Id);
        Assert.Equal(tipo, dica.Tipo);
        Assert.Equal(titulo, dica.Titulo);
        Assert.Equal(conteudo, dica.Conteudo);
        Assert.Equal(relevancia, dica.Relevancia);
        Assert.Equal(fonte, dica.Fonte);
    }

    [Fact]
    public void Create_SemFonte_RetornaInstanciaComFonteNull()
    {
        // Arrange & Act
        var dica = Dica.Create("id-1", TipoDica.Informacao, "Título", "Conteúdo", 0.5);

        // Assert
        Assert.Null(dica.Fonte);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComIdVazio_LancaArgumentException(string? idInvalido)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            Dica.Create(idInvalido!, TipoDica.Referencia, "Título", "Conteúdo", 0.8));

        Assert.Equal("id", exception.ParamName);
        Assert.Contains("Id é obrigatório", exception.Message);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComTituloVazio_LancaArgumentException(string? tituloInvalido)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            Dica.Create("id-1", TipoDica.Referencia, tituloInvalido!, "Conteúdo", 0.8));

        Assert.Equal("titulo", exception.ParamName);
        Assert.Contains("Título é obrigatório", exception.Message);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComConteudoVazio_LancaArgumentException(string? conteudoInvalido)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            Dica.Create("id-1", TipoDica.Referencia, "Título", conteudoInvalido!, 0.8));

        Assert.Equal("conteudo", exception.ParamName);
        Assert.Contains("Conteúdo é obrigatório", exception.Message);
    }

    [Theory]
    [InlineData(-0.1)]
    [InlineData(-1.0)]
    [InlineData(-100)]
    public void Create_ComRelevanciaAbaixoDeZero_LancaArgumentOutOfRangeException(double relevanciaInvalida)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentOutOfRangeException>(() =>
            Dica.Create("id-1", TipoDica.Referencia, "Título", "Conteúdo", relevanciaInvalida));

        Assert.Equal("relevancia", exception.ParamName);
        Assert.Contains("Relevância deve estar entre 0 e 1", exception.Message);
    }

    [Theory]
    [InlineData(1.1)]
    [InlineData(2.0)]
    [InlineData(100)]
    public void Create_ComRelevanciaAcimaDeUm_LancaArgumentOutOfRangeException(double relevanciaInvalida)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentOutOfRangeException>(() =>
            Dica.Create("id-1", TipoDica.Referencia, "Título", "Conteúdo", relevanciaInvalida));

        Assert.Equal("relevancia", exception.ParamName);
        Assert.Contains("Relevância deve estar entre 0 e 1", exception.Message);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(0.5)]
    [InlineData(1)]
    public void Create_ComRelevanciaValida_NaoLancaExcecao(double relevanciaValida)
    {
        // Act
        var dica = Dica.Create("id-1", TipoDica.Referencia, "Título", "Conteúdo", relevanciaValida);

        // Assert
        Assert.Equal(relevanciaValida, dica.Relevancia);
    }
}
