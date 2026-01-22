using CoreLedger.Application.Assistente.Interfaces;
using CoreLedger.Application.Interfaces;
using CoreLedger.Application.Interfaces.QueryServices;
using CoreLedger.Infrastructure.Configuration;
using CoreLedger.Infrastructure.Http;
using CoreLedger.Infrastructure.Options;
using CoreLedger.Infrastructure.Persistence;
using CoreLedger.Infrastructure.Services;
using CoreLedger.Infrastructure.Services.QueryServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace CoreLedger.Infrastructure;

/// <summary>
///     Extension methods for registering Infrastructure layer services.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        // Configure options
        services.Configure<DatabaseOptions>(configuration.GetSection("Database"));
        services.Configure<HttpClientOptions>(configuration.GetSection("HttpClient"));
        services.Configure<RabbitMQOptions>(configuration.GetSection("RabbitMQ"));
        services.Configure<B3ImportOptions>(configuration.GetSection("B3Import"));

        // Get database options for DbContext configuration
        var databaseOptions = configuration.GetSection("Database").Get<DatabaseOptions>() ?? new DatabaseOptions();

        services.AddDbContext<ApplicationDbContext>(options =>
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection");

            options.UseNpgsql(
                connectionString,
                npgsqlOptions => npgsqlOptions
                    .EnableRetryOnFailure(
                        databaseOptions.MaxRetryCount,
                        TimeSpan.FromSeconds(databaseOptions.MaxRetryDelaySeconds),
                        null)
                    .CommandTimeout(databaseOptions.CommandTimeoutSeconds)
                    .MigrationsAssembly(typeof(ApplicationDbContext).Assembly.FullName));
        });

        // Register IApplicationDbContext for handlers
        services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        // Query Services for complex RFC-8040 filtering operations
        services.AddScoped<IAccountQueryService, AccountQueryService>();
        services.AddScoped<ISecurityQueryService, SecurityQueryService>();
        services.AddScoped<ICoreJobQueryService, CoreJobQueryService>();
        services.AddScoped<IAuditLogQueryService, AuditLogQueryService>();
        services.AddScoped<ICalendarioQueryService, CalendarioQueryService>();
        services.AddScoped<IIndexadorQueryService, IndexadorQueryService>();
        services.AddScoped<IHistoricoIndexadorQueryService, HistoricoIndexadorQueryService>();

        // Query Services for Cadastros module (Fundo, Instituicao)
        services.AddScoped<IFundoQueryService, FundoQueryService>();
        services.AddScoped<IInstituicaoQueryService, InstituicaoQueryService>();

        // Get HTTP client options for Auth0 service configuration
        var httpClientOptions =
            configuration.GetSection("HttpClient").Get<HttpClientOptions>() ?? new HttpClientOptions();

        // HttpClient for Auth0 API calls
        services.AddHttpClient<IAuth0Service, Auth0Service>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(httpClientOptions.Auth0TimeoutSeconds);
            client.DefaultRequestHeaders.Add("User-Agent", httpClientOptions.UserAgent);
        });

        // User management service
        services.AddScoped<IUserService, UserService>();

        services.AddSingleton<IMessagePublisher, RabbitMQPublisher>();
        services.AddScoped<IB3ImportProcessor, B3ImportProcessor>();

        // Claude LLM Service for AI assistant
        // Supports configuration via appsettings.json or environment variable ANTHROPIC_API_KEY
        services.Configure<ClaudeOptions>(options =>
        {
            configuration.GetSection(ClaudeOptions.Section).Bind(options);

            // Fallback to environment variable if ApiKey not set in configuration
            if (string.IsNullOrEmpty(options.ApiKey))
            {
                var envApiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY");
                if (!string.IsNullOrEmpty(envApiKey))
                {
                    options.ApiKey = envApiKey;
                }
            }
        });

        // Register timing handler for HTTP diagnostics
        services.AddTransient<HttpTimingHandler>();

        // Configure optimized HttpClient for Claude API
        services.AddHttpClient<ILlmService, ClaudeLlmService>((serviceProvider, client) =>
        {
            var claudeOptions = serviceProvider.GetRequiredService<IOptions<ClaudeOptions>>().Value;

            // Set base address and headers
            client.BaseAddress = new Uri("https://api.anthropic.com/v1/messages");
            client.DefaultRequestHeaders.Add("Accept", "application/json");
            client.DefaultRequestHeaders.Add("x-api-key", claudeOptions.ApiKey);
            client.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");

            // Set timeout (LLM calls can take time)
            client.Timeout = TimeSpan.FromSeconds(claudeOptions.TimeoutSeconds);
        })
        .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
        {
            // DNS refresh to pick up IP changes (important for long-running services)
            // Prevents stale DNS cache in Kubernetes/cloud environments
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),

            // Close idle connections after 2 minutes to free resources
            PooledConnectionIdleTimeout = TimeSpan.FromMinutes(2),

            // Maximum concurrent connections to api.anthropic.com
            MaxConnectionsPerServer = 10,

            // Enable automatic decompression for gzip/brotli/deflate responses
            // Anthropic API supports compression, saving bandwidth
            AutomaticDecompression = System.Net.DecompressionMethods.All,

            // Enable HTTP/2 multiplexing for better performance
            EnableMultipleHttp2Connections = true,

            // Security: prevent automatic redirects
            AllowAutoRedirect = false
        })
        .AddHttpMessageHandler<HttpTimingHandler>();

        return services;
    }
}