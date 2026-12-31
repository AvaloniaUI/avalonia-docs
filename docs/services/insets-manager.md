---
id: insets-manager
title: Insets Manager
description: "Manage system bar visibility, safe area padding, and edge-to-edge display on mobile and browser platforms in Avalonia."
doc-type: reference
---

The `InsetsManager` allows you to interact with the platform's system bars and handle changes to the safe area of the mobile window. 

The `InsetsManager` can be access through an instance of `TopLevel` or `Window`, for more details on accessing `TopLevel` please visit [TopLevel](/docs/fundamentals/top-level) page.

```csharp
var insetsManager = TopLevel.GetTopLevel(control).InsetsManager;
```

:::note
This service is implemented on mobile and browser backends. For desktop window decoration customization, use `Window.ExtendClientAreaToDecorationsHint` with `WindowDrawnDecorations`. See [How to: Work with windows](/docs/how-to/window-how-to#creating-a-custom-title-bar) for details.
:::

:::note
Starting with Avalonia 11.1, any Avalonia app will automatically adjust its root view accordingly to the inset values. This behavior can be disabled by setting `TopLevel.AutoSafeAreaPadding="False"` attached property value on the root view.
:::

## Properties

### IsSystemBarVisible
Gets or sets a value indicating whether the system bars are visible. Returns null if the platform doesn't support showing or hiding system bars.

```csharp
bool? IsSystemBarVisible { get; set; }
```

### DisplayEdgeToEdgePreference
Gets or sets whether your app wants the window to draw edge-to-edge, behind any visible system bars. This is a request: the platform can override it, so read `DisplaysEdgeToEdge` to find out what is actually applied.

```csharp
bool DisplayEdgeToEdgePreference { get; set; }
```

The default is `false` on Android and `true` on iOS. `PageNavigationHost` sets it to `true` when it is attached to a `TopLevel`.

To draw behind the system bars, set the preference once the control is attached to the visual tree, because `TopLevel.GetTopLevel` returns `null` before that:

```csharp
protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
{
    base.OnAttachedToVisualTree(e);

    if (TopLevel.GetTopLevel(this)?.InsetsManager is { } insetsManager)
    {
        insetsManager.DisplayEdgeToEdgePreference = true;
    }
}
```

When the window draws edge-to-edge, Avalonia still applies `SafeAreaPadding` to the root view's `Padding`, so your content stays clear of the system bars while the root view's background fills the area behind them. To let content draw under the bars too, set `TopLevel.AutoSafeAreaPadding="False"` on the root view and handle `SafeAreaPadding` yourself.

:::info
`DisplayEdgeToEdge` was removed in Avalonia 12. Use `DisplayEdgeToEdgePreference` to set the value and `DisplaysEdgeToEdge` to read the current state. See [Breaking changes in Avalonia 12](/docs/avalonia12-breaking-changes).
:::

### DisplaysEdgeToEdge
Gets whether the window is currently drawn edge-to-edge. This can differ from `DisplayEdgeToEdgePreference` when the platform forces edge-to-edge display.

```csharp
bool DisplaysEdgeToEdge { get; }
```

### Android 15 (targetSdk 35+) behavior

Android 15 enforces edge-to-edge display for apps that target SDK 35 or later. When your app's `targetSdkVersion` is 35 or higher and the device runs Android 15 (API level 35) or later:

- `DisplaysEdgeToEdge` is always `true`, whatever the value of `DisplayEdgeToEdgePreference`.
- Setting `DisplayEdgeToEdgePreference` has no effect on the window. Avalonia doesn't change any window flags; Android itself draws the app edge-to-edge.
- `SafeAreaPadding` returns the status bar, navigation bar, and display cutout insets that Android reports, so with `TopLevel.AutoSafeAreaPadding` left at its default the root view is still padded clear of the system bars.
- `SystemBarColor` doesn't change the status bar or navigation bar color. It only controls whether Android enforces a contrast scrim behind the navigation bar: on API level 35 the scrim is turned off only when `SystemBarColor` is `Colors.Transparent`, and on API level 36 and later it is always turned off.

On devices running Android 15 or later, Avalonia never sets the status bar or navigation bar color, even when your app targets an SDK below 35.

### SafeAreaPadding
Gets the current safe area padding. The safe area represents the portion of the window that is not obscured by system bars.

```csharp
Thickness SafeAreaPadding { get; }
```

### SystemBarColor
Gets or sets the color of the platform's system bars. Returns null if the platform doesn't support setting the system bar color.

```csharp
Color? SystemBarColor { get; set; }
```

## Events

### SafeAreaChanged
Occurs when the safe area for the current window changes. This can happen when system bars are shown or hidden, or when the window's size or orientation changes.

```csharp
event EventHandler<SafeAreaChangedArgs>? SafeAreaChanged;
```

#### SafeAreaChangedArgs

SafeAreaChangedArgs is a class that provides data for the SafeAreaChanged event.

#### SafeAreaPadding
Gets the new safe area padding.

```csharp
public Thickness SafeAreaPadding { get; }
```

## SystemBarTheme

SystemBarTheme is an enumeration with values that represent light and dark themes for the system bar.

### Light
The system bar has a light background and a dark foreground.

### Dark
The system bar has a dark background and a light foreground.


## Platform compatibility

| Feature        | Windows | macOS | Linux | Browser | Android |  iOS |
|---------------|-------|-------|-------|-------|-------|-------|
| `IsSystemBarVisible` | ✗ | ✗ | ✗ | ✓* | ✓ | ✓ |
| `DisplayEdgeToEdgePreference` | ✗ | ✗ | ✗ | ✗  | ✓** | ✓ |
| `DisplaysEdgeToEdge` | ✗ | ✗ | ✗ | ✗  | ✓ | ✓ |
| `SafeAreaPadding` | ✗ | ✗ | ✗ | ✓* | ✓ | ✓ |
| `SystemBarColor` | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ |
| `SafeAreaChanged` | ✗ | ✗ | ✗ | ✓* | ✓ | ✓ |

\* - only mobile Chromium browsers support IInsetsManager API.

\** - ignored on Android 15 and later when the app targets SDK 35 or later. See [Android 15 (targetSdk 35+) behavior](#android-15-targetsdk-35-behavior).

## See also

- [Input Pane](/docs/services/input-pane): Software keyboard state and boundaries.
- [TopLevel](/docs/fundamentals/top-level): Accessing platform services from controls.