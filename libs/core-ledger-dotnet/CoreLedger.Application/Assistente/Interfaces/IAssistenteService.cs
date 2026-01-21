namespace CoreLedger.Application.Assistente.Interfaces;

using DTOs;

public interface IAssistenteService
{
    Task<DicasResponse> ObterDicasAsync(DicasRequest request, CancellationToken ct = default);
    Task<DicasResponse> ObterDicasPorEtapaAsync(int etapaId, string? tipoFundo = null, string? publicoAlvo = null, CancellationToken ct = default);
    Task RegistrarFeedbackAsync(FeedbackRequest request, CancellationToken ct = default);
}
