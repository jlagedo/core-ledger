using System.Diagnostics;
using Microsoft.Extensions.Logging;

namespace CoreLedger.Infrastructure.Http;

/// <summary>
/// DelegatingHandler that logs detailed timing information for HTTP requests.
/// Measures upload time, server processing time, download time, and total request time.
/// </summary>
public class HttpTimingHandler : DelegatingHandler
{
    private readonly ILogger<HttpTimingHandler> _logger;

    public HttpTimingHandler(ILogger<HttpTimingHandler> logger)
    {
        _logger = logger;
    }

    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken)
    {
        var requestUri = request.RequestUri?.ToString() ?? "unknown";
        var method = request.Method.ToString();

        var totalStopwatch = Stopwatch.StartNew();
        var phaseStopwatch = Stopwatch.StartNew();

        long? requestSize = null;
        if (request.Content != null)
        {
            // Get request size before sending
            requestSize = request.Content.Headers.ContentLength;
        }

        _logger.LogDebug(
            "HTTP {Method} {Uri} - Starting request (Size: {RequestSize} bytes)",
            method,
            requestUri,
            requestSize?.ToString() ?? "unknown");

        HttpResponseMessage response;
        long uploadMs;

        try
        {
            // Phase 1: Send request (upload)
            response = await base.SendAsync(request, cancellationToken);
            uploadMs = phaseStopwatch.ElapsedMilliseconds;
        }
        catch (Exception ex)
        {
            var failedMs = totalStopwatch.ElapsedMilliseconds;
            _logger.LogError(ex,
                "HTTP {Method} {Uri} - Request FAILED after {TotalMs}ms",
                method,
                requestUri,
                failedMs);
            throw;
        }

        // Phase 2: Read response headers (already received at this point)
        var waitMs = phaseStopwatch.ElapsedMilliseconds - uploadMs;
        phaseStopwatch.Restart();

        // Phase 3: Read response body (download)
        long downloadMs;
        long? responseSize = null;

        try
        {
            responseSize = response.Content.Headers.ContentLength;

            // Load content into buffer to measure download time
            // This allows the content to be read again by the consuming code
            await response.Content.LoadIntoBufferAsync();
            downloadMs = phaseStopwatch.ElapsedMilliseconds;
        }
        catch (Exception ex)
        {
            var failedMs = totalStopwatch.ElapsedMilliseconds;
            _logger.LogError(ex,
                "HTTP {Method} {Uri} - Response download FAILED after {TotalMs}ms (Upload: {UploadMs}ms, Wait: {WaitMs}ms)",
                method,
                requestUri,
                failedMs,
                uploadMs,
                waitMs);
            throw;
        }

        totalStopwatch.Stop();
        var totalMs = totalStopwatch.ElapsedMilliseconds;

        var logLevel = totalMs > 5000 ? LogLevel.Warning : LogLevel.Information;

        _logger.Log(logLevel,
            "HTTP {Method} {Uri} - {StatusCode} | ⏱️ Total: {TotalMs}ms (⬆️ Upload: {UploadMs}ms, ⏳ Wait: {WaitMs}ms, ⬇️ Download: {DownloadMs}ms) | 📊 Request: {RequestSize}B, Response: {ResponseSize}B",
            method,
            requestUri,
            (int)response.StatusCode,
            totalMs,
            uploadMs,
            waitMs,
            downloadMs,
            requestSize?.ToString() ?? "?",
            responseSize?.ToString() ?? "?");

        return response;
    }
}
