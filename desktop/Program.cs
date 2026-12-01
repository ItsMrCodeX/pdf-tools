using System.Threading;
using System.Windows.Forms;

namespace ZeroPdf.Desktop;

internal static class Program
{
    private const string MutexName = @"Local\ZeroPDF.SingleInstance";

    [STAThread]
    private static void Main(string[] args)
    {
        using var mutex = new Mutex(
            initiallyOwned: true,
            MutexName,
            out var isFirstInstance
        );

        if (!isFirstInstance)
        {
            MessageBox.Show(
                "ZeroPDF ya se está ejecutando. Búscalo en la bandeja del sistema.",
                "ZeroPDF",
                MessageBoxButtons.OK,
                MessageBoxIcon.Information
            );
            return;
        }

        try
        {
            Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        }
        catch (InvalidOperationException)
        {
            // Si el entorno ya ha creado una ventana, seguimos con el modo actual.
        }

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        var options = LaunchOptions.Parse(args);
        LocalServer server;

        try
        {
            var assets = EmbeddedAssets.Load();
            server = new LocalServer(assets, options.Port);
            server.Start();
        }
        catch (Exception error)
        {
            MessageBox.Show(
                $"No se pudo iniciar ZeroPDF.\n\n{error.Message}",
                "ZeroPDF",
                MessageBoxButtons.OK,
                MessageBoxIcon.Error
            );
            return;
        }

        using (server)
        {
            if (!options.NoBrowser)
            {
                try
                {
                    BrowserLauncher.Open(server.Url);
                }
                catch (Exception error)
                {
                    MessageBox.Show(
                        $"No se pudo abrir el navegador.\n\nAbre esta dirección: {server.Url}\n\n{error.Message}",
                        "ZeroPDF",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                }
            }

            try
            {
                Application.Run(new TrayApplicationContext(server));
            }
            catch (Exception error)
            {
                MessageBox.Show(
                    $"ZeroPDF se ha detenido.\n\n{error.Message}",
                    "ZeroPDF",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        GC.KeepAlive(mutex);
    }
}
