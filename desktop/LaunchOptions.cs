namespace ZeroPdf.Desktop;

internal sealed record LaunchOptions(bool NoBrowser, int Port)
{
    public static LaunchOptions Parse(string[] args)
    {
        var noBrowser = false;
        var port = 0;

        for (var index = 0; index < args.Length; index += 1)
        {
            var argument = args[index];

            if (argument.Equals("--no-browser", StringComparison.OrdinalIgnoreCase))
            {
                noBrowser = true;
                continue;
            }

            if (
                argument.StartsWith("--port=", StringComparison.OrdinalIgnoreCase)
                && int.TryParse(argument.AsSpan("--port=".Length), out var inlinePort)
            )
            {
                port = inlinePort;
                continue;
            }

            if (
                argument.Equals("--port", StringComparison.OrdinalIgnoreCase)
                && index + 1 < args.Length
                && int.TryParse(args[index + 1], out var nextPort)
            )
            {
                port = nextPort;
                index += 1;
            }
        }

        if (port is < 0 or > 65535)
        {
            port = 0;
        }

        return new LaunchOptions(noBrowser, port);
    }
}
