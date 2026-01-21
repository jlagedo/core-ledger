namespace CoreLedger.Domain.Assistente.Entities;

public class DocumentoConhecimento
{
    public Guid Id { get; private set; }
    public string Nome { get; private set; }
    public string TipoDocumento { get; private set; }
    public int Versao { get; private set; }
    public DateOnly? DataPublicacao { get; private set; }
    public DateTime DataUpload { get; private set; }
    public Guid? UploadPorUsuarioId { get; private set; }
    public bool Ativo { get; private set; }

    private List<string> _tags = new();
    public IReadOnlyList<string> Tags => _tags.AsReadOnly();

    private List<string> _tiposFundo = new();
    public IReadOnlyList<string> TiposFundo => _tiposFundo.AsReadOnly();

    private List<int> _etapasWizard = new();
    public IReadOnlyList<int> EtapasWizard => _etapasWizard.AsReadOnly();

    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private DocumentoConhecimento(string nome, string tipoDocumento, Guid? uploadPorUsuarioId, DateOnly? dataPublicacao)
    {
        Id = Guid.NewGuid();
        Nome = nome;
        TipoDocumento = tipoDocumento;
        Versao = 1;
        DataPublicacao = dataPublicacao;
        DataUpload = DateTime.UtcNow;
        UploadPorUsuarioId = uploadPorUsuarioId;
        Ativo = true;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public static DocumentoConhecimento Create(string nome, string tipoDocumento, Guid? uploadPorUsuarioId = null, DateOnly? dataPublicacao = null)
    {
        if (string.IsNullOrWhiteSpace(nome))
        {
            throw new ArgumentException("Nome é obrigatório", nameof(nome));
        }

        if (string.IsNullOrWhiteSpace(tipoDocumento))
        {
            throw new ArgumentException("TipoDocumento é obrigatório", nameof(tipoDocumento));
        }

        return new DocumentoConhecimento(nome, tipoDocumento, uploadPorUsuarioId, dataPublicacao);
    }

    public void SetMetadados(IEnumerable<string>? tags, IEnumerable<string>? tiposFundo, IEnumerable<int>? etapasWizard)
    {
        _tags = tags?.ToList() ?? new List<string>();
        _tiposFundo = tiposFundo?.ToList() ?? new List<string>();
        _etapasWizard = etapasWizard?.ToList() ?? new List<int>();
        UpdatedAt = DateTime.UtcNow;
    }

    public void Desativar()
    {
        Ativo = false;
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementarVersao()
    {
        Versao++;
        UpdatedAt = DateTime.UtcNow;
    }
}
