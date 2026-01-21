using CoreLedger.Application.Assistente.DTOs;
using CoreLedger.Application.Assistente.Interfaces;

namespace CoreLedger.API.Endpoints;

/// <summary>
///     Minimal API endpoints for AI Assistant tips and feedback.
/// </summary>
public static class AssistenteEndpoints
{
    private static readonly string LoggerName = typeof(AssistenteEndpoints).Name;

    public static IEndpointRouteBuilder MapAssistenteEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/assistente")
            .WithTags("Assistente")
            .RequireAuthorization();

        group.MapPost("/dicas", ObterDicas)
            .WithName("ObterDicas")
            .Produces<DicasResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest);

        group.MapGet("/dicas/etapa/{etapaId:int}", ObterDicasPorEtapa)
            .WithName("ObterDicasPorEtapa")
            .Produces<DicasResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status400BadRequest);

        group.MapPost("/feedback", RegistrarFeedback)
            .WithName("RegistrarFeedback")
            .Produces(StatusCodes.Status204NoContent)
            .Produces(StatusCodes.Status400BadRequest);

        return routes;
    }

    private static async Task<IResult> ObterDicas(
        DicasRequest request,
        IAssistenteService assistenteService,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        var logger = loggerFactory.CreateLogger(LoggerName);

        // Validação: Etapa deve estar entre 1 e 8
        if (request.Etapa < 1 || request.Etapa > 8)
        {
            logger.LogWarning("Invalid Etapa value: {Etapa}", request.Etapa);
            return Results.BadRequest("Etapa deve estar entre 1 e 8");
        }

        logger.LogInformation("Obtaining tips for step {Etapa}", request.Etapa);

        var response = await assistenteService.ObterDicasAsync(request, cancellationToken);

        logger.LogInformation("Returned {Count} tips for step {Etapa}", response.Dicas.Count, request.Etapa);

        return Results.Ok(response);
    }

    private static async Task<IResult> ObterDicasPorEtapa(
        int etapaId,
        string? tipoFundo,
        string? publicoAlvo,
        IAssistenteService assistenteService,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        var logger = loggerFactory.CreateLogger(LoggerName);

        // Validação: etapaId deve estar entre 1 e 8
        if (etapaId < 1 || etapaId > 8)
        {
            logger.LogWarning("Invalid etapaId value: {EtapaId}", etapaId);
            return Results.BadRequest("Etapa deve estar entre 1 e 8");
        }

        logger.LogInformation("Obtaining tips for step {EtapaId}", etapaId);

        var response = await assistenteService.ObterDicasPorEtapaAsync(etapaId, tipoFundo, publicoAlvo, cancellationToken);

        logger.LogInformation("Returned {Count} tips for step {EtapaId}", response.Dicas.Count, etapaId);

        return Results.Ok(response);
    }

    private static async Task<IResult> RegistrarFeedback(
        FeedbackRequest request,
        IAssistenteService assistenteService,
        ILoggerFactory loggerFactory,
        CancellationToken cancellationToken)
    {
        var logger = loggerFactory.CreateLogger(LoggerName);

        // Validação: DicaId é obrigatório
        if (string.IsNullOrWhiteSpace(request.DicaId))
        {
            logger.LogWarning("Missing DicaId in feedback request");
            return Results.BadRequest("DicaId é obrigatório");
        }

        logger.LogInformation("Registering feedback for tip {DicaId}", request.DicaId);

        await assistenteService.RegistrarFeedbackAsync(request, cancellationToken);

        logger.LogInformation("Feedback registered successfully for tip {DicaId}", request.DicaId);

        return Results.NoContent();
    }
}
