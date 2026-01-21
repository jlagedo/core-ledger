using CoreLedger.Infrastructure.Services;
using Xunit;

namespace CoreLedger.UnitTests.Infrastructure.Services;

public class ClaudeLlmServiceJsonExtractionTests
{
    #region JSON em Markdown Code Block

    [Fact]
    public void ExtractJson_ComMarkdownCodeBlockJson_ExtraiConteudo()
    {
        // Arrange
        var content = """
            Aqui estão as dicas:
            ```json
            {"dicas": [{"tipo": "sugestao", "titulo": "Dica 1"}]}
            ```
            Espero que ajude!
            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal("""{"dicas": [{"tipo": "sugestao", "titulo": "Dica 1"}]}""", result);
    }

    [Fact]
    public void ExtractJson_ComMarkdownCodeBlockSemLinguagem_ExtraiConteudo()
    {
        // Arrange
        var content = """
            Resultado:
            ```
            {"tipo": "referencia", "titulo": "CVM 175"}
            ```
            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal("""{"tipo": "referencia", "titulo": "CVM 175"}""", result);
    }

    [Fact]
    public void ExtractJson_ComMarkdownCodeBlockMultilinha_ExtraiConteudo()
    {
        // Arrange
        var content = """
            ```json
            {
              "dicas": [
                {
                  "tipo": "sugestao",
                  "titulo": "Dica formatada"
                }
              ]
            }
            ```
            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Contains("\"dicas\"", result);
        Assert.Contains("\"tipo\": \"sugestao\"", result);
    }

    #endregion

    #region JSON no Meio de Texto

    [Fact]
    public void ExtractJson_ComJsonNoMeioDeTexto_ExtraiObjeto()
    {
        // Arrange
        var content = """
            Aqui está a resposta: {"tipo": "alerta", "conteudo": "Atenção"} e mais texto depois.
            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal("""{"tipo": "alerta", "conteudo": "Atenção"}""", result);
    }

    [Fact]
    public void ExtractJson_ComArrayNoMeioDeTexto_ExtraiArray()
    {
        // Arrange
        var content = """
            As dicas são: [{"tipo": "info"}, {"tipo": "sugestao"}] para você.
            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal("""[{"tipo": "info"}, {"tipo": "sugestao"}]""", result);
    }

    #endregion

    #region JSON Puro

    [Fact]
    public void ExtractJson_ComJsonPuroObjeto_RetornaIgual()
    {
        // Arrange
        var content = """{"dicas": [{"tipo": "referencia"}]}""";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(content, result);
    }

    [Fact]
    public void ExtractJson_ComJsonPuroArray_RetornaIgual()
    {
        // Arrange
        var content = """[{"tipo": "sugestao"}, {"tipo": "alerta"}]""";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(content, result);
    }

    [Fact]
    public void ExtractJson_ComJsonPuroComEspacos_RetornaTrimado()
    {
        // Arrange
        var content = """

            {"dicas": []}

            """;

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal("""{"dicas": []}""", result);
    }

    #endregion

    #region Casos de Borda

    [Fact]
    public void ExtractJson_ComStringVazia_RetornaVazio()
    {
        // Arrange
        var content = "";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(string.Empty, result);
    }

    [Fact]
    public void ExtractJson_ComNull_RetornaVazio()
    {
        // Arrange
        string? content = null;

        // Act
        var result = ClaudeLlmService.ExtractJson(content!);

        // Assert
        Assert.Equal(string.Empty, result);
    }

    [Fact]
    public void ExtractJson_ComTextoSemJson_RetornaVazio()
    {
        // Arrange
        var content = "Este é um texto sem nenhum JSON.";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(string.Empty, result);
    }

    [Fact]
    public void ExtractJson_ComJsonAninhado_ExtraiCompleto()
    {
        // Arrange
        var content = """{"outer": {"inner": {"deep": "value"}}}""";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(content, result);
    }

    [Fact]
    public void ExtractJson_ComStringContendoChaves_ExtraiCorretamente()
    {
        // Arrange
        var content = """{"texto": "Use {placeholder} aqui"}""";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(content, result);
    }

    [Fact]
    public void ExtractJson_ComStringContendoEscape_ExtraiCorretamente()
    {
        // Arrange
        var content = """{"texto": "Aspas \"escapadas\" aqui"}""";

        // Act
        var result = ClaudeLlmService.ExtractJson(content);

        // Assert
        Assert.Equal(content, result);
    }

    #endregion
}
