using System.IO.Compression;
using System.Reflection;

namespace ZeroPdf.Desktop;

internal static class EmbeddedAssets
{
    private const string ResourceName = "ZeroPdf.Desktop.wwwroot.zip";

    public static IReadOnlyDictionary<string, byte[]> Load()
    {
        var assembly = Assembly.GetExecutingAssembly();
        using var stream =
            assembly.GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException(
                "No se encontró el paquete de la aplicación."
            );
        using var archive = new ZipArchive(stream, ZipArchiveMode.Read);
        var assets = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        foreach (var entry in archive.Entries)
        {
            if (string.IsNullOrEmpty(entry.Name))
            {
                continue;
            }

            var key = entry.FullName.Replace('\\', '/').TrimStart('/');
            using var entryStream = entry.Open();
            using var buffer = new MemoryStream();
            entryStream.CopyTo(buffer);
            assets[key] = buffer.ToArray();
        }

        if (!assets.ContainsKey("index.html"))
        {
            throw new InvalidOperationException(
                "El paquete no contiene index.html."
            );
        }

        return assets;
    }
}
