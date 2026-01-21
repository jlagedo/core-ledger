using System.Reflection;
using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Assistente.Options;
using CoreLedger.Application.Assistente.Services;
using CoreLedger.Application.Behaviors;
using CoreLedger.Domain.Cadastros.Services;
using FluentValidation;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CoreLedger.Application;

/// <summary>
///     Extension methods for registering Application layer services.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = Assembly.GetExecutingAssembly();

        services.AddMediatR(cfg =>
        {
            cfg.RegisterServicesFromAssembly(assembly);
            cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
        });

        services.AddAutoMapper(cfg => { }, assembly);
        services.AddValidatorsFromAssembly(assembly);

        // Register Domain Services
        services.AddScoped<FundoDomainService>();

        return services;
    }

    public static IServiceCollection AddAssistenteServices(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // Bind PureModelOptions from configuration
        services.Configure<PureModelOptions>(
            configuration.GetSection(PureModelOptions.Section));

        // Always register StaticAssistenteService (used for fallback)
        services.AddScoped<StaticAssistenteService>();

        // Check if PureModel is enabled
        var pureModelEnabled = configuration
            .GetSection(PureModelOptions.Section)
            .GetValue("Enabled", true);

        if (pureModelEnabled)
        {
            services.AddScoped<IAssistenteService, PureModelAssistenteService>();
        }
        else
        {
            services.AddScoped<IAssistenteService, StaticAssistenteService>();
        }

        return services;
    }
}