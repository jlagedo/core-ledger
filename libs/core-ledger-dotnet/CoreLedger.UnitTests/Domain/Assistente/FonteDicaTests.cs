using CoreLedger.Domain.Assistente.ValueObjects;
using Xunit;

namespace CoreLedger.UnitTests.Domain.Assistente;

public class FonteDicaTests
{
    [Fact]
    public void Create_ComDocumento_RetornaInstanciaCorreta()
    {
        // Arrange
        var documento = "Manual ANBIMA";

        // Act
        var fonte = FonteDica.Create(documento);

        // Assert
        Assert.Equal(documento, fonte.Documento);
        Assert.Null(fonte.Secao);
        Assert.Null(fonte.DataAtualizacao);
    }

    [Fact]
    public void Create_ComTodosCampos_RetornaInstanciaCorreta()
    {
        // Arrange
        var documento = "Instrução CVM 175";
        var secao = "Capítulo III";
        var dataAtualizacao = new DateOnly(2024, 1, 15);

        // Act
        var fonte = FonteDica.Create(documento, secao, dataAtualizacao);

        // Assert
        Assert.Equal(documento, fonte.Documento);
        Assert.Equal(secao, fonte.Secao);
        Assert.Equal(dataAtualizacao, fonte.DataAtualizacao);
    }

    [Fact]
    public void Create_ComSecaoSemData_RetornaInstanciaCorreta()
    {
        // Arrange
        var documento = "Manual ANBIMA";
        var secao = "Seção 2.1";

        // Act
        var fonte = FonteDica.Create(documento, secao);

        // Assert
        Assert.Equal(documento, fonte.Documento);
        Assert.Equal(secao, fonte.Secao);
        Assert.Null(fonte.DataAtualizacao);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_ComDocumentoVazio_LancaArgumentException(string? documentoInvalido)
    {
        // Act & Assert
        var exception = Assert.Throws<ArgumentException>(() =>
            FonteDica.Create(documentoInvalido!));

        Assert.Equal("documento", exception.ParamName);
        Assert.Contains("Documento é obrigatório", exception.Message);
    }
}
