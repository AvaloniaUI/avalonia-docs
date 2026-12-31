---
id: macostrafficlightshost
title: MacOSTrafficLightsHost
description: A control that reserves layout space for and positions the native macOS close, minimize, and zoom window buttons inside a custom title bar.
doc-type: reference
---

`MacOSTrafficLightsHost` is a [`Control`](/api/avalonia/controls/control) in the `Avalonia.Controls` namespace that reserves layout space for and positions the native macOS window buttons (close, minimize, and zoom) inside a custom title bar.

For step-by-step usage in a custom title bar, see [How to: Work with windows](/docs/how-to/window-how-to#positioning-macos-window-buttons).

:::info
`MacOSTrafficLightsHost` is available starting with Avalonia 12.3.
:::

## When to use

When you extend client content into the title bar (`ExtendClientAreaToDecorationsHint="True"`) while keeping native macOS chrome (`WindowDecorations="Full"`), macOS places the close, minimize, and zoom buttons at a fixed system offset by default.

Place `MacOSTrafficLightsHost` inside your custom title bar layout when you want the native window buttons to align with a taller title bar, toolbar, or tab strip, and want adjacent controls to flow after the button group automatically.

## Methods

`MacOSTrafficLightsHost` inherits layout and visibility properties such as `Margin`, `Width`, `Height`, `HorizontalAlignment`, `VerticalAlignment`, and `IsVisible` from `Control`, and adds one static method:

```csharp
public static Size GetTrafficLightsSize(Window window)
```

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `window` | [`Window`](/api/avalonia/controls/window) | The window that contains the buttons. Throws `ArgumentNullException` if `null`. |

**Returns:** [`Size`](/api/avalonia/size)

Returns the size of the native macOS window button group in device-independent pixels, or a zero `Size` (`0, 0`) when not on macOS or while the buttons cannot be placed in the client area.

## Layout and platform behavior

- **Requirements for custom placement.** Custom placement is active only on macOS when `ExtendClientAreaToDecorationsHint` is `True`, [`WindowDecorations`](/api/avalonia/controls/windowdecorations) is `Full`, and the window is not in native full-screen mode (`WindowState.FullScreen`). In all other states and on all other platforms, `MacOSTrafficLightsHost` measures to `(0, 0)` and `GetTrafficLightsSize` returns `(0, 0)`.
- **Measurement and alignment.** Without an explicit `Width` or `Height`, the control measures to the native button group's size. When the arranged bounds are larger than the button group (for example, when stretched vertically across a tall title bar), the button group is centered within those bounds. When the arranged bounds are smaller than the button group, the buttons keep their native size and align to the top-leading corner of the control.
- **Native view rendering.** Because the close, minimize, and zoom buttons are native AppKit views, they do not follow Avalonia clipping, `Opacity`, or `RenderTransform` values applied to the host or its ancestors. Moving the buttons below the default system title bar height expands the native title bar hit-test region without changing `WindowDecorationMargin`.
- **Flow direction.** Placement tracks the host's position in window coordinates and respects the native macOS title bar layout direction independently of the window content's `FlowDirection`.
- **Visibility and multiple hosts.** If a window contains more than one visible `MacOSTrafficLightsHost`, the first attached visible host receives the buttons. Hiding (`IsVisible="False"`) or removing the active host from the visual tree restores the default macOS system layout (or transfers placement to the next attached visible host).

:::tip
On non-macOS platforms, `MacOSTrafficLightsHost` measures to `(0, 0)`, but explicit `Margin`, `Width`, or `Height` values on the control still take up layout space. In cross-platform title bars, apply spacing conditionally with [`OnPlatform`](/docs/platform-specific-guides/xaml#onplatform-markup-extension), such as `Margin="{OnPlatform '0', macOS='16,0'}"`.
:::

## Example

```xml
<Window xmlns="https://github.com/avaloniaui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        x:Class="MyApp.MainWindow"
        Title="My App"
        Width="640" Height="420"
        ExtendClientAreaToDecorationsHint="True">
  <DockPanel>
    <Grid DockPanel.Dock="Top"
          Height="52"
          ColumnDefinitions="Auto,*"
          Background="#20808080"
          WindowDecorationProperties.ElementRole="TitleBar">
      <MacOSTrafficLightsHost Margin="{OnPlatform '0', macOS='16,0'}" />
      <TextBlock Grid.Column="1"
                 Text="My App"
                 Margin="12,0"
                 VerticalAlignment="Center" />
    </Grid>

    <Border Padding="16">
      <TextBlock Text="Window content" />
    </Border>
  </DockPanel>
</Window>
```

## See also

- [`Window`](/controls/primitives/window)
- [`WindowDrawnDecorations`](/controls/primitives/windowdrawndecorations)
- [How to: Work with windows](/docs/how-to/window-how-to#positioning-macos-window-buttons)
- [macOS platform guide](/docs/platform-specific-guides/macos#custom-title-bars-and-window-buttons)
