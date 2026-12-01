using System.Diagnostics;

namespace ZeroPdf.Desktop;

internal static class BrowserLauncher
{
    public static void Open(string url)
    {
        var process = Process.Start(
            new ProcessStartInfo(url)
            {
                UseShellExecute = true,
            }
        );

        if (process is null)
        {
            throw new InvalidOperationException("El navegador no devolvió un proceso.");
        }
    }
}
