using System.Net;
using System.Net.Sockets;
using System.Text;

namespace ZeroPdf.Desktop;

internal sealed class LocalServer : IDisposable
{
    private readonly IReadOnlyDictionary<string, byte[]> _assets;
    private readonly TcpListener _listener;
    private readonly CancellationTokenSource _cancellation = new();
    private Task? _acceptTask;
    private bool _disposed;

    public LocalServer(IReadOnlyDictionary<string, byte[]> assets, int port)
    {
        _assets = assets;
        _listener = new TcpListener(IPAddress.Loopback, port);
    }

    public string Url { get; private set; } = string.Empty;

    public void Start()
    {
        _listener.Start();
        var endpoint = (IPEndPoint)_listener.LocalEndpoint;
        Url = $"http://127.0.0.1:{endpoint.Port}/";
        _acceptTask = AcceptLoopAsync(_cancellation.Token);
    }

    private async Task AcceptLoopAsync(CancellationToken cancellationToken)
    {
        while (!cancellationToken.IsCancellationRequested)
        {
            TcpClient client;

            try
            {
                client = await _listener.AcceptTcpClientAsync(cancellationToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (ObjectDisposedException)
            {
                break;
            }
            catch (SocketException)
            {
                if (cancellationToken.IsCancellationRequested)
                {
                    break;
                }

                continue;
            }

            _ = HandleClientAsync(client, cancellationToken);
        }
    }

    private async Task HandleClientAsync(
        TcpClient client,
        CancellationToken cancellationToken
    )
    {
        using (client)
        using (var stream = client.GetStream())
        {
            try
            {
                using var reader = new StreamReader(
                    stream,
                    Encoding.ASCII,
                    detectEncodingFromByteOrderMarks: false,
                    bufferSize: 1024,
                    leaveOpen: true
                );
                var requestLine = await reader.ReadLineAsync(cancellationToken);

                if (string.IsNullOrWhiteSpace(requestLine))
                {
                    return;
                }

                while (!string.IsNullOrEmpty(await reader.ReadLineAsync(cancellationToken)))
                {
                    // Consumimos las cabeceras; no hay cuerpo en GET ni HEAD.
                }

                var parts = requestLine.Split(
                    ' ',
                    StringSplitOptions.RemoveEmptyEntries
                );

                if (parts.Length < 2)
                {
                    await WriteStatusAsync(stream, 400, "Bad Request", cancellationToken);
                    return;
                }

                var method = parts[0];
                var target = parts[1];

                if (!method.Equals("GET", StringComparison.OrdinalIgnoreCase)
                    && !method.Equals("HEAD", StringComparison.OrdinalIgnoreCase))
                {
                    await WriteStatusAsync(
                        stream,
                        405,
                        "Method Not Allowed",
                        cancellationToken
                    );
                    return;
                }

                var queryIndex = target.IndexOf('?');
                var path = queryIndex >= 0 ? target[..queryIndex] : target;
                path = Uri.UnescapeDataString(path).TrimStart('/');

                if (path.Length == 0)
                {
                    path = "index.html";
                }

                if (!_assets.TryGetValue(path, out var body))
                {
                    await WriteStatusAsync(stream, 404, "Not Found", cancellationToken);
                    return;
                }

                var header =
                    $"HTTP/1.1 200 OK\r\n"
                    + $"Content-Type: {GetContentType(path)}\r\n"
                    + $"Content-Length: {body.Length}\r\n"
                    + "Cache-Control: no-store\r\n"
                    + "Connection: close\r\n"
                    + "X-Content-Type-Options: nosniff\r\n"
                    + "\r\n";
                var headerBytes = Encoding.ASCII.GetBytes(header);

                await stream.WriteAsync(headerBytes, cancellationToken);

                if (method.Equals("GET", StringComparison.OrdinalIgnoreCase))
                {
                    await stream.WriteAsync(body, cancellationToken);
                }

                await stream.FlushAsync(cancellationToken);
            }
            catch (Exception)
            {
                // El navegador puede cerrar una conexión mientras se sirve un recurso.
            }
        }
    }

    private static async Task WriteStatusAsync(
        NetworkStream stream,
        int statusCode,
        string message,
        CancellationToken cancellationToken
    )
    {
        var body = Encoding.UTF8.GetBytes(message + "\n");
        var header =
            $"HTTP/1.1 {statusCode} {message}\r\n"
            + "Content-Type: text/plain; charset=utf-8\r\n"
            + $"Content-Length: {body.Length}\r\n"
            + "Connection: close\r\n"
            + "\r\n";

        await stream.WriteAsync(
            Encoding.ASCII.GetBytes(header),
            cancellationToken
        );
        await stream.WriteAsync(body, cancellationToken);
        await stream.FlushAsync(cancellationToken);
    }

    private static string GetContentType(string path)
    {
        return Path.GetExtension(path).ToLowerInvariant() switch
        {
            ".html" => "text/html; charset=utf-8",
            ".js" or ".mjs" => "text/javascript; charset=utf-8",
            ".css" => "text/css; charset=utf-8",
            ".json" or ".map" => "application/json; charset=utf-8",
            ".svg" => "image/svg+xml",
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".webp" => "image/webp",
            ".ico" => "image/x-icon",
            ".woff2" => "font/woff2",
            ".woff" => "font/woff",
            ".ttf" => "font/ttf",
            ".txt" => "text/plain; charset=utf-8",
            _ => "application/octet-stream",
        };
    }

    public void Dispose()
    {
        if (_disposed)
        {
            return;
        }

        _disposed = true;
        _cancellation.Cancel();
        _listener.Stop();

        try
        {
            _acceptTask?.Wait(TimeSpan.FromSeconds(1));
        }
        catch (Exception)
        {
            // El socket ya estaba cerrado.
        }

        _cancellation.Dispose();
    }
}
