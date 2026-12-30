---
id: linux
title: Linux issues
sidebar_label: Linux
description: Troubleshoot Avalonia apps on Linux that start without showing a window, including logging, Wayland fallback, and missing native libraries.
doc-type: troubleshooting
---

## Application starts but no window appears

The process starts and keeps running, but no window is shown and no exception reaches your code.

### Enable console logging

Some startup problems, such as the Wayland backend falling back to X11 or GPU rendering failing to initialize, are reported through Avalonia's logging system rather than as exceptions. `LogToTrace()` writes to `System.Diagnostics.Trace`, which does not print to the terminal by default.

Write log output to the console instead, then run the application from a terminal:

```csharp
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToTextWriter(Console.Out);
```

`LogToTextWriter` logs events at `Warning` level and above by default. To log more detail, pass a lower level, such as `LogToTextWriter(Console.Out, LogEventLevel.Debug)`. `LogEventLevel` is in the `Avalonia.Logging` namespace. For more options, see [Logging errors and warnings](/docs/app-development/logging-errors-and-warnings).

### Check how the Wayland backend is enabled

If your application enables the native Wayland backend, check which method it calls:

- `UseWayland()` throws at startup if the backend cannot connect to a compositor or fails to initialize. It does not fall back to X11.
- `UseWaylandWithFallback()` falls back to the backend configured before it, such as X11 from `UsePlatformDetect()`. With logging enabled, the console shows a warning in the `Platform` area that starts with `Unable to initialize the Wayland backend, falling back`, followed by the error.

If you select the backend yourself, for example by checking `WAYLAND_DISPLAY`, consider replacing that check with `UseWaylandWithFallback()`. See [Enabling the Wayland backend](/docs/platform-specific-guides/linux#enabling-the-wayland-backend).

### Check for missing native libraries

Minimal installations, containers, and live images can be missing system libraries that the Wayland backend loads at runtime, such as `libwayland-client.so.0`, `libwayland-cursor.so.0`, and `libxkbcommon.so.0`. For the full list, see [Required native libraries](/docs/platform-specific-guides/linux#required-native-libraries).

To check whether a library is installed, look it up in the dynamic linker cache:

```bash
/sbin/ldconfig -p | grep libwayland-client.so.0
```

If the command prints nothing, install the package that provides the library using your distribution's package manager.

If EGL cannot be initialized, the Wayland backend logs an error in the `OpenGL` area and renders with software rendering instead, so a missing `libEGL.so.1` does not by itself stop a window from appearing.

## See also

- [Desktop Linux](/docs/platform-specific-guides/linux)
- [Logging errors and warnings](/docs/app-development/logging-errors-and-warnings)
- [Deploying to Desktop Linux](/docs/deployment/linux)
