using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Prompts;
using Xunit;

namespace CoreLedger.UnitTests.Application.Assistente;

public class DicasPromptTemplateTests
{
    #region System Prompt

    [Fact]
    public void GetSystemPrompt_RetornaPromptEmPortugues()
    {
        // Act
        var result = DicasPromptTemplate.GetSystemPrompt();

        // Assert
        Assert.Contains("português brasileiro", result, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void GetSystemPrompt_MencionaCVM175()
    {
        // Act
        var result = DicasPromptTemplate.GetSystemPrompt();

        // Assert
        Assert.Contains("CVM 175", result);
    }

    [Fact]
    public void GetSystemPrompt_MencionaANBIMA()
    {
        // Act
        var result = DicasPromptTemplate.GetSystemPrompt();

        // Assert
        Assert.Contains("ANBIMA", result);
    }

    [Fact]
    public void GetSystemPrompt_DefineTresTiposDeDica()
    {
        // Act
        var result = DicasPromptTemplate.GetSystemPrompt();

        // Assert
        Assert.Contains("referencia", result);
        Assert.Contains("sugestao", result);
        Assert.Contains("alerta", result);
    }

    [Fact]
    public void GetSystemPrompt_EspecificaFormatoJSON()
    {
        // Act
        var result = DicasPromptTemplate.GetSystemPrompt();

        // Assert
        Assert.Contains("JSON", result);
        Assert.Contains("\"dicas\"", result);
    }

    #endregion

    #region User Prompt - Contexto Completo

    [Fact]
    public void BuildUserPrompt_ComContextoCompleto_GeraTodasAsSecoes()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 5,
            TipoFundo = "FIA",
            ClassificacaoCvm = "Ações",
            PublicoAlvo = "Investidor Qualificado",
            ContextoFormulario = new Dictionary<string, object>
            {
                { "taxaAdministracao", 2.0m },
                { "taxaPerformance", 20.0m }
            }
        };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.Contains("Etapa atual", result);
        Assert.Contains("5", result);
        Assert.Contains("Taxas", result);
        Assert.Contains("FIA", result);
        Assert.Contains("Ações", result);
        Assert.Contains("Investidor Qualificado", result);
        Assert.Contains("Taxa Administracao", result);
        Assert.Contains("Taxa Performance", result);
    }

    [Fact]
    public void BuildUserPrompt_ComEtapa_MapeiaLabelCorreto()
    {
        // Arrange & Act & Assert - Verifica cada etapa
        AssertEtapaLabel(1, "Identificação");
        AssertEtapaLabel(2, "Classificação");
        AssertEtapaLabel(3, "Características");
        AssertEtapaLabel(4, "Parâmetros de Cota");
        AssertEtapaLabel(5, "Taxas");
        AssertEtapaLabel(6, "Prazos");
        AssertEtapaLabel(7, "Classes");
        AssertEtapaLabel(8, "Parâmetros FIDC");
        AssertEtapaLabel(9, "Vínculos");
        AssertEtapaLabel(10, "Documentos");
        AssertEtapaLabel(11, "Revisão");
    }

    private static void AssertEtapaLabel(int etapa, string expectedLabel)
    {
        var request = new DicasRequest { Etapa = etapa };
        var result = DicasPromptTemplate.BuildUserPrompt(request);
        Assert.Contains(expectedLabel, result);
    }

    [Fact]
    public void BuildUserPrompt_ComEtapaDesconhecida_UsaFallback()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 99 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.Contains("Etapa 99", result);
    }

    #endregion

    #region User Prompt - Contexto Vazio

    [Fact]
    public void BuildUserPrompt_ComContextoVazio_NaoQuebra()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.NotEmpty(result);
        Assert.Contains("Etapa atual", result);
        Assert.Contains("Identificação", result);
    }

    [Fact]
    public void BuildUserPrompt_SemTipoFundo_NaoIncluiCampo()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.DoesNotContain("Tipo de Fundo", result);
    }

    [Fact]
    public void BuildUserPrompt_SemClassificacaoCvm_NaoIncluiCampo()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.DoesNotContain("Classificação CVM", result);
    }

    [Fact]
    public void BuildUserPrompt_SemPublicoAlvo_NaoIncluiCampo()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.DoesNotContain("Público Alvo", result);
    }

    [Fact]
    public void BuildUserPrompt_SemContextoFormulario_NaoIncluiSecao()
    {
        // Arrange
        var request = new DicasRequest { Etapa = 1 };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.DoesNotContain("Valores Já Preenchidos", result);
    }

    #endregion

    #region Formatação de Nomes de Campo

    [Fact]
    public void FormatFieldName_CamelCase_ConvertePraEspacado()
    {
        // Act & Assert
        Assert.Equal("Taxa Administracao", DicasPromptTemplate.FormatFieldName("taxaAdministracao"));
        Assert.Equal("High Water Mark", DicasPromptTemplate.FormatFieldName("highWaterMark"));
        Assert.Equal("Nome Fantasia", DicasPromptTemplate.FormatFieldName("nomeFantasia"));
    }

    [Fact]
    public void FormatFieldName_PalavraSimples_CapitalizaPrimeira()
    {
        // Act & Assert
        Assert.Equal("Nome", DicasPromptTemplate.FormatFieldName("nome"));
        Assert.Equal("Cnpj", DicasPromptTemplate.FormatFieldName("cnpj"));
    }

    #endregion

    #region Formatação de Valores

    [Fact]
    public void BuildUserPrompt_ComValorBooleano_FormataSimNao()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 1,
            ContextoFormulario = new Dictionary<string, object>
            {
                { "fundoFechado", true },
                { "exclusivo", false }
            }
        };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.Contains("Sim", result);
        Assert.Contains("Não", result);
    }

    [Fact]
    public void BuildUserPrompt_ComValorDecimal_FormataNumero()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 1,
            ContextoFormulario = new Dictionary<string, object>
            {
                { "taxa", 2.5m }
            }
        };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.Contains("2,50", result);
    }

    [Fact]
    public void BuildUserPrompt_ComValorNulo_IgnoraCampo()
    {
        // Arrange
        var request = new DicasRequest
        {
            Etapa = 1,
            ContextoFormulario = new Dictionary<string, object>
            {
                { "campoNulo", null! },
                { "campoPreenchido", "valor" }
            }
        };

        // Act
        var result = DicasPromptTemplate.BuildUserPrompt(request);

        // Assert
        Assert.DoesNotContain("Campo Nulo", result);
        Assert.Contains("Campo Preenchido", result);
    }

    #endregion

    #region GetEtapaLabel

    [Fact]
    public void GetEtapaLabel_ComEtapaValida_RetornaLabel()
    {
        // Act & Assert
        Assert.Equal("Identificação", DicasPromptTemplate.GetEtapaLabel(1));
        Assert.Equal("Taxas", DicasPromptTemplate.GetEtapaLabel(5));
        Assert.Equal("Parâmetros FIDC", DicasPromptTemplate.GetEtapaLabel(8));
        Assert.Equal("Vínculos", DicasPromptTemplate.GetEtapaLabel(9));
        Assert.Equal("Revisão", DicasPromptTemplate.GetEtapaLabel(11));
    }

    [Fact]
    public void GetEtapaLabel_ComEtapaInvalida_RetornaFallback()
    {
        // Act
        var result = DicasPromptTemplate.GetEtapaLabel(99);

        // Assert
        Assert.Equal("Etapa 99", result);
    }

    #endregion
}
