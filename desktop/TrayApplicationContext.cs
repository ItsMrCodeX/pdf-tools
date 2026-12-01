using System.Drawing;
using System.Windows.Forms;

namespace ZeroPdf.Desktop;

internal sealed class TrayApplicationContext : ApplicationContext
{
    private readonly LocalServer _server;
    private readonly NotifyIcon _notifyIcon;
    private readonly ContextMenuStrip _menu;
    private readonly Icon _icon;
    private bool _closing;

    public TrayApplicationContext(LocalServer server)
    {
        _server = server;
        _icon =
            Icon.ExtractAssociatedIcon(Environment.ProcessPath ?? Application.ExecutablePath)
            ?? SystemIcons.Application;

        _menu = new ContextMenuStrip();
        _menu.Items.Add(
            new ToolStripMenuItem("Abrir ZeroPDF", null, (_, _) => OpenBrowser())
        );
        _menu.Items.Add(
            new ToolStripMenuItem("Copiar dirección", null, (_, _) => CopyAddress())
        );
        _menu.Items.Add(new ToolStripSeparator());
        _menu.Items.Add(
            new ToolStripMenuItem("Salir", null, (_, _) => ExitApplication())
        );

        _notifyIcon = new NotifyIcon
        {
            Icon = _icon,
            Text = "ZeroPDF",
            Visible = true,
            ContextMenuStrip = _menu,
        };
        _notifyIcon.DoubleClick += (_, _) => OpenBrowser();
    }

    private void OpenBrowser()
    {
        try
        {
            BrowserLauncher.Open(_server.Url);
        }
        catch (Exception error)
        {
            MessageBox.Show(
                $"No se pudo abrir el navegador.\n\nAbre esta dirección: {_server.Url}\n\n{error.Message}",
                "ZeroPDF",
                MessageBoxButtons.OK,
                MessageBoxIcon.Warning
            );
        }
    }

    private void CopyAddress()
    {
        try
        {
            Clipboard.SetText(_server.Url);
        }
        catch (Exception)
        {
            // El portapapeles puede estar bloqueado por otra aplicación.
        }
    }

    private void ExitApplication()
    {
        if (_closing)
        {
            return;
        }

        _closing = true;
        _notifyIcon.Visible = false;
        _notifyIcon.Dispose();
        _menu.Dispose();
        _icon.Dispose();
        _server.Dispose();
        ExitThread();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _notifyIcon.Dispose();
            _menu.Dispose();
            _icon.Dispose();
            _server.Dispose();
        }

        base.Dispose(disposing);
    }
}
