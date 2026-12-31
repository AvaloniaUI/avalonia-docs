---
id: logging-errors-and-warnings
title: Logging errors and warnings
description: Enable and configure Avalonia diagnostic logging using the LogToTrace method and log areas.
doc-type: how-to
---

import LogToTraceOutputScreenshot from '/img/guides/app-development/log-to-trace-output.png';

This guide shows you how to log warnings and errors in Avalonia using the standard `System.Diagnostics.Trace` component.

## Enabling logs

The code to achieve logging is added to your project by the Avalonia solution templates if you use them.

To enable, or to check that logging is enabled, follow this procedure:

-  Locate the **Program.cs** file for your application.
-  Check that the `BuildAvaloniaApp` method calls `LogToTrace`, for example:

```csharp
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToTrace();
```

Without parameters, `LogToTrace` will log messages with a severity of `Warning` or higher. You can change this to another level by passing a `LogEventLevel` parameter to the `LogToTrace` call. For example:

```csharp
using Avalonia.Logging;
...
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToTrace(LogEventLevel.Verbose)
```

:::info
For the full API documentation, see the [`LogEventLevel` enum reference](/api/avalonia/logging/logeventlevel).
:::

Log messages are then shown in the **Debug** view of the **Output** window of your IDE. For example, with verbose logging enabled:

<Image light={LogToTraceOutputScreenshot} alt="Verbose log output in the IDE Debug Output window" position="center" maxWidth={400} cornerRadius="true"/>

If you want to re-route these messages to different location, you can use the methods on the `System.Diagnostics.Trace` component.

## Log area

Each message from Avalonia is assigned an area that can be used to filter the log. These are described by the members of `Avalonia.Logging.LogArea` static class:

* `Property`
* `Binding`
* `Animations`
* `Visual`
* `Layout`
* `Control`

You can restrict the log to a specific area, or areas by adding arguments of type `Avalonia.Logging.LogArea` after the `LogEventLevel` argument in the `LogToTrace` call. For example, this will log only property and layout messages:

```csharp
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToTrace(LogEventLevel.Debug, LogArea.Property, LogArea.Layout);
```

## Alternative log targets

### LogToDelegate

Route log messages to a callback. The callback receives each message as a single formatted string that includes the log area, the message, and the type of the source object:

```csharp
using Avalonia.Logging;
...
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToDelegate(message => Console.WriteLine(message), LogEventLevel.Information);
```

As with `LogToTrace`, the minimum level defaults to `Warning`, and you can pass `LogArea` values after the level to restrict the areas that are logged.

### LogToTextWriter

Write log messages to any `TextWriter`, such as a file or `Console.Out`:

```csharp
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToTextWriter(File.CreateText("avalonia.log"));
```

## Logging from your own code

The logging methods on this page configure Avalonia's own diagnostic output. Your application code can write to the same sink through `Logger.TryGet`:

```csharp
using Avalonia.Logging;
...
Logger.TryGet(LogEventLevel.Information, "MyApp")?.Log(this, "Switched to page {Index}", index);
```

`Logger.TryGet` returns `null` when no sink is configured or when the sink does not accept the given level and area, so use the `?.` operator. The level you pass to `LogToTrace` or `LogToDelegate` is a minimum: with the default `Warning` level, `Information` messages are discarded. If you restrict the sink to specific areas, include your own area name, or your messages are discarded too. Your messages are mixed with the framework's messages in the same output.

For general application logging, you can use any .NET logging library instead, such as [`Microsoft.Extensions.Logging`](https://learn.microsoft.com/dotnet/core/extensions/logging). Avalonia does not provide a public bridge between its `Logger` and `ILogger`, so the two are configured separately.

:::note
On Windows, an application whose `OutputType` is `WinExe` does not have a console window, so `Console.WriteLine` output is not visible when you run it outside the IDE. Output written with `LogToTrace` appears in the IDE's **Output** window when you run the application under the debugger.
:::

## Log sinks

The `LogToTrace` extension method uses `StringLogSink`. Avalonia supports custom sinks by implementing `ILogSink`. Assigning your custom sink to `Avalonia.Logging.Logger.Sink` will allow Avalonia to use it.

```csharp title='Extension method to assign Logger.Sink'
using Avalonia.Controls;
using Avalonia.Logging;

namespace MyNamespace;
public static class MyLogExtensions
{
    public static AppBuilder LogToMySink(this AppBuilder builder, 
        LogEventLevel level = LogEventLevel.Warning, 
        params string[] areas)
    {
        Logger.Sink = new MyLogSink(level, areas);
        return builder;
    }
}
```

```csharp title='Startup with custom sink'
public static AppBuilder BuildAvaloniaApp()
    => AppBuilder.Configure<App>()
        .UsePlatformDetect()
        .LogToMySink();
```

:::info
View the source code on _GitHub_ [`StringLogSink.cs`](https://github.com/AvaloniaUI/Avalonia/blob/master/src/Avalonia.Base/Logging/StringLogSink.cs)
:::

## See also

- [Setting Unhandled Exceptions](/docs/app-development/setting-unhandled-exceptions): Handling unhandled exceptions in your application.
- [LogEventLevel API reference](/api/avalonia/logging/logeventlevel): Available log severity levels.
