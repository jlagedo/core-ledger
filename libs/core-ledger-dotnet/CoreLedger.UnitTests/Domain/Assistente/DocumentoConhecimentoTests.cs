using CoreLedger.Domain.Assistente.Entities;
using Xunit;

namespace CoreLedger.UnitTests.Domain.Assistente;

public class DocumentoConhecimentoTests
{
    [Fact]
    public void Create_GeraNovoGuid()
    {
        // Act
        var doc1 = DocumentoConhecimento.Create("Doc 1", "anbima");
        var doc2 = DocumentoConhecimento.Create("Doc 2", "cvm");

        // Assert
        Assert.NotEqual(Guid.Empty, doc1.Id);
        Assert.NotEqual(Guid.Empty, doc2.Id);
        Assert.NotEqual(doc1.Id, doc2.Id);
    }

    [Fact]
    public void Create_AtivoPorPadrao()
    {
        // Act
        var doc = DocumentoConhecimento.Create("Manual ANBIMA", "anbima");

        // Assert
        Assert.True(doc.Ativo);
    }

    [Fact]
    public void Create_VersaoIniciaCom1()
    {
        // Act
        var doc = DocumentoConhecimento.Create("Manual ANBIMA", "anbima");

        // Assert
        Assert.Equal(1, doc.Versao);
    }

    [Fact]
    public void Create_PreencheCreatedAtEUpdatedAt()
    {
        // Arrange
        var antes = DateTime.UtcNow;

        // Act
        var doc = DocumentoConhecimento.Create("Manual ANBIMA", "anbima");

        // Assert
        var depois = DateTime.UtcNow;
        Assert.InRange(doc.CreatedAt, antes, depois);
        Assert.InRange(doc.UpdatedAt, antes, depois);
    }

    [Fact]
    public void Create_ComTodosCampos_RetornaInstanciaCorreta()
    {
        // Arrange
        var nome = "Instrução CVM 175";
        var tipo = "cvm";
        var userId = Guid.NewGuid();
        var dataPublicacao = new DateOnly(2024, 1, 15);

        // Act
        var doc = DocumentoConhecimento.Create(nome, tipo, userId, dataPublicacao);

        // Assert
        Assert.Equal(nome, doc.Nome);
        Assert.Equal(tipo, doc.TipoDocumento);
        Assert.Equal(userId, doc.UploadPorUsuarioId);
        Assert.Equal(dataPublicacao, doc.DataPublicacao);
    }

    [Fact]
    public void Desativar_DefineAtivoComoFalso()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        var updatedAtAntes = doc.UpdatedAt;
        Thread.Sleep(10);

        // Act
        doc.Desativar();

        // Assert
        Assert.False(doc.Ativo);
        Assert.True(doc.UpdatedAt > updatedAtAntes);
    }

    [Fact]
    public void IncrementarVersao_IncrementaVersao()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        var versaoInicial = doc.Versao;
        var updatedAtAntes = doc.UpdatedAt;
        Thread.Sleep(10);

        // Act
        doc.IncrementarVersao();

        // Assert
        Assert.Equal(versaoInicial + 1, doc.Versao);
        Assert.True(doc.UpdatedAt > updatedAtAntes);
    }

    [Fact]
    public void IncrementarVersao_IncrementaMultiplasVezes()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");

        // Act
        doc.IncrementarVersao();
        doc.IncrementarVersao();
        doc.IncrementarVersao();

        // Assert
        Assert.Equal(4, doc.Versao);
    }

    [Fact]
    public void SetMetadados_AtualizaListasEUpdatedAt()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        var tags = new[] { "tag1", "tag2" };
        var tiposFundo = new[] { "FIA", "FIM" };
        var etapas = new[] { 1, 2, 3 };
        var updatedAtAntes = doc.UpdatedAt;
        Thread.Sleep(10);

        // Act
        doc.SetMetadados(tags, tiposFundo, etapas);

        // Assert
        Assert.Equal(tags, doc.Tags);
        Assert.Equal(tiposFundo, doc.TiposFundo);
        Assert.Equal(etapas, doc.EtapasWizard);
        Assert.True(doc.UpdatedAt > updatedAtAntes);
    }

    [Fact]
    public void SetMetadados_ComNull_CriaListasVazias()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");

        // Act
        doc.SetMetadados(null, null, null);

        // Assert
        Assert.Empty(doc.Tags);
        Assert.Empty(doc.TiposFundo);
        Assert.Empty(doc.EtapasWizard);
    }

    [Fact]
    public void SetMetadados_SubstituiListas()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        doc.SetMetadados(new[] { "old1" }, new[] { "FIA" }, new[] { 1 });

        // Act
        doc.SetMetadados(new[] { "new1", "new2" }, new[] { "FIM" }, new[] { 2, 3 });

        // Assert
        Assert.Equal(new[] { "new1", "new2" }, doc.Tags);
        Assert.Equal(new[] { "FIM" }, doc.TiposFundo);
        Assert.Equal(new[] { 2, 3 }, doc.EtapasWizard);
    }

    [Fact]
    public void Tags_RetornaReadOnlyList()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        doc.SetMetadados(new[] { "tag1" }, null, null);

        // Act & Assert
        Assert.IsAssignableFrom<IReadOnlyList<string>>(doc.Tags);
    }

    [Fact]
    public void TiposFundo_RetornaReadOnlyList()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        doc.SetMetadados(null, new[] { "FIA" }, null);

        // Act & Assert
        Assert.IsAssignableFrom<IReadOnlyList<string>>(doc.TiposFundo);
    }

    [Fact]
    public void EtapasWizard_RetornaReadOnlyList()
    {
        // Arrange
        var doc = DocumentoConhecimento.Create("Manual", "anbima");
        doc.SetMetadados(null, null, new[] { 1 });

        // Act & Assert
        Assert.IsAssignableFrom<IReadOnlyList<int>>(doc.EtapasWizard);
    }
}
