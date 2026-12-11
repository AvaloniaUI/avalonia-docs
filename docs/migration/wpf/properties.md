---
id: properties
title: Properties
description: Migrate WPF DependencyProperty code to Avalonia styled, direct and attached properties, including source-generated properties.
doc-type: migration
---

Avalonia's property system is conceptually similar to WPF's `DependencyProperty` system, but uses a cleaner, strongly-typed generic API. If you are familiar with WPF dependency properties, you will find most of the same concepts in Avalonia: styling, data binding, animation, value inheritance, and default values all work through the property system. The main differences are in registration syntax and how you respond to property changes.

## Property types

WPF has a single `DependencyProperty` class used for all scenarios. Avalonia splits this into three distinct types, each optimized for a specific use case. All three share a common base class, `AvaloniaProperty`.

| WPF | Avalonia | When to Use |
|---|---|---|
| `DependencyProperty` | `StyledProperty` | Properties that participate in styling, animation, and value inheritance. |
| `DependencyProperty` (read-only) | `DirectProperty` | Read-only properties, performance-sensitive properties, or properties that wrap a CLR backing field. |
| `DependencyProperty.RegisterAttached` | `AttachedProperty` | Properties in an independent container which are set on child elements. |

## Registration

### Styled properties

In WPF, you register a `DependencyProperty` with a static field and a call to `DependencyProperty.Register`.

In Avalonia, you use `[GeneratedStyledProperty]` with the [property source generator](/docs/properties/source-generated-properties), or register manually with `AvaloniaProperty.Register`. Notice that Avalonia uses generics to avoid casting in the `GetValue` call, and the default value is passed as a named parameter rather than through a metadata object.

<Tabs groupId="wpf-avalonia">

<TabItem value="wpf" label="WPF">

```csharp
public class MyControl : Control
{
    public static readonly DependencyProperty CornerRadiusProperty =
        DependencyProperty.Register(
            nameof(CornerRadius),
            typeof(double),
            typeof(MyControl),
            new PropertyMetadata(0.0));

    public double CornerRadius
    {
        get => (double)GetValue(CornerRadiusProperty);
        set => SetValue(CornerRadiusProperty, value);
    }
}
```

</TabItem>

<TabItem value="avalonia-generated" label="Avalonia (source-generated)">

```csharp
public partial class MyControl : Control
{
    [GeneratedStyledProperty(DefaultValue = 0.0)]
    public partial double CornerRadius { get; set; }
}
```

</TabItem>

<TabItem value="avalonia-manual" label="Avalonia (manual)">

```csharp
public class MyControl : Control
{
    public static readonly StyledProperty<double> CornerRadiusProperty =
        AvaloniaProperty.Register<MyControl, double>(
            nameof(CornerRadius),
            defaultValue: 0.0);

    public double CornerRadius
    {
        get => GetValue(CornerRadiusProperty);
        set => SetValue(CornerRadiusProperty, value);
    }
}
```

</TabItem>

</Tabs>

### Direct properties

In Avalonia, a `DirectProperty` reads and writes directly from a CLR backing field instead of going through the property system's value store. This makes it useful for read-only properties or properties where you want maximum performance.

Avalonia direct properties have no direct WPF equivalent. The closest comparison is a read-only `DependencyProperty`.

```csharp
public partial class MyControl : Control
{
    [GeneratedDirectProperty(UnsetValue="Pending")]
    public partial string? Status { get; set; }
}
```

:::note
The above example uses the [property source generator](/docs/properties/source-generated-properties). If your direct property needs extra logic in the setter, you may need to [register manually instead](#property-source-generator).
:::

### Attached properties

In WPF, you use `DependencyProperty.RegisterAttached`.

In Avalonia, you use `[GeneratedAttachedProperty]` with the [property source generator](/docs/properties/source-generated-properties), or register manually with `AvaloniaProperty.RegisterAttached`.

<Tabs groupId="wpf-avalonia">

<TabItem value="wpf" label="WPF">

```csharp
public static class DimExtensions
{
    public static readonly DependencyProperty IsDimmedProperty =
        DependencyProperty.RegisterAttached(
            "IsDimmed",
            typeof(bool),
            typeof(DimExtensions),
            new PropertyMetadata(false, OnIsDimmedChanged));

    public static bool GetIsDimmed(UIElement element)
        => (bool)element.GetValue(IsDimmedProperty);

    public static void SetIsDimmed(UIElement element, bool value)
        => element.SetValue(IsDimmedProperty, value);

    private static void OnIsDimmedChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        if (d is UIElement element)
            element.Opacity = (bool)e.NewValue ? 0.5 : 1.0;
    }
}
```

</TabItem>

<TabItem value="avalonia-generated" label="Avalonia (source-generated)">

```csharp
public static partial class DimExtensions
{
    // The generator also adds SetIsDimmed.
    [GeneratedAttachedProperty(DefaultValue = false)]
    public static partial bool GetIsDimmed(Control element);

    static DimExtensions()
    {
        IsDimmedProperty.Changed.AddClassHandler<Control>((control, _) =>
            control.Opacity = GetIsDimmed(control) ? 0.5 : 1.0);
    }
}
```

</TabItem>

<TabItem value="avalonia-manual" label="Avalonia (manual)">

```csharp
public class DimExtensions : AvaloniaObject
{
    public static readonly AttachedProperty<bool> IsDimmedProperty =
        AvaloniaProperty.RegisterAttached<DimExtensions, Control, bool>(
            "IsDimmed",
            defaultValue: false);

    public static bool GetIsDimmed(Control element)
        => element.GetValue(IsDimmedProperty);

    public static void SetIsDimmed(Control element, bool value)
        => element.SetValue(IsDimmedProperty, value);

    static DimExtensions()
    {
        IsDimmedProperty.Changed.AddClassHandler<Control>((control, _) =>
            control.Opacity = GetIsDimmed(control) ? 0.5 : 1.0);
    }
}
```

</TabItem>

</Tabs>

### Property source generator

Avalonia includes a [property source generator](/docs/properties/source-generated-properties) since version 12.2.0. The source generator allows properties to be auto-generated from a `partial` member declaration.

In most cases, WPF properties can be converted to Avalonia properties using the source generator. However, there are certain situations where manual registration is your only option:

- **Defaults that aren't constants.** Attribute arguments must be constants, so a default such as `Brushes.Transparent` or `new Thickness(4)` cannot be set by `DefaultValue`.
- **Logic in the CLR accessors.** The generator writes the accessors, so you cannot add extra code to them. A direct property whose setter checks or changes the value needs manual registration.

:::note
The source generator needs C# 13 or later. Projects that target .NET 8 use C# 12 by default, so you must set `LangVersion` to `13` or later in the project file. For more information, see [Source-generated properties](/docs/properties/source-generated-properties).
:::

## Property changed callbacks

### WPF approach

In WPF, you pass a `PropertyChangedCallback` inside `PropertyMetadata` at registration time:

```csharp
public static readonly DependencyProperty IsActiveProperty =
    DependencyProperty.Register(
        nameof(IsActive),
        typeof(bool),
        typeof(MyControl),
        new PropertyMetadata(false, OnIsActiveChanged));

private static void OnIsActiveChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
{
    var control = (MyControl)d;
    control.UpdateVisualState();
}
```

### Avalonia approaches

Avalonia offers two ways to respond to property changes.

**Option 1: Override `OnPropertyChanged`**

The recommended approach for control authors is to override `OnPropertyChanged` on the control itself:

```csharp
protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
{
    base.OnPropertyChanged(change);

    if (change.Property == IsActiveProperty)
    {
        var newValue = change.GetNewValue<bool>();
        UpdateVisualState();
    }
}
```

**Option 2: Class handler via `Changed.AddClassHandler`**

You can also register a static class handler, typically in the control's static constructor. This is similar in spirit to the WPF `PropertyChangedCallback`, but it is registered separately from the property definition:

```csharp
static MyControl()
{
    IsActiveProperty.Changed.AddClassHandler<MyControl>((control, args) =>
    {
        control.UpdateVisualState();
    });
}
```

Both approaches are equivalent in effect. Overriding `OnPropertyChanged` is often cleaner when you need to handle changes to multiple properties in one place.

## Default values

In WPF, default values are supplied through a `PropertyMetadata` object/

```csharp
new PropertyMetadata(0.0)
```

In Avalonia, the default value is an attribute property on the `[Generated]` attribute, or a named parameter on the `Register` method. Note that the `DefaultValue` attribute on source-generated properties only accept compile-time constants, such as numbers, strings, `bool` values, enum values and `null`.

```csharp
// Source-generated
[GeneratedStyledProperty(DefaultValue = 0.0)]
public partial double CornerRadius { get; set; }

// Manual registration
AvaloniaProperty.Register<MyControl, double>(
    nameof(CornerRadius),
    defaultValue: 0.0);
```

:::tip
If you need to override the default value in a derived class, use `OverrideDefaultValue` in the static constructor of the subclass. See [Overriding default values](/docs/properties/metadata-and-callbacks#overriding-default-values) for an example.
:::

## Coercion

In WPF, you supply a `CoerceValueCallback` in the `PropertyMetadata`.

```csharp
new PropertyMetadata(0.0, null, CoerceOpacity)
```

In Avalonia, name a coercion method in the `[Generated]` attribute, or pass a `coerce` function in a manual property registration. The coercion function receives the `AvaloniaObject` instance and the proposed value, and returns the corrected value.

```csharp
// Source-generated
[GeneratedStyledProperty(DefaultValue = 1.0, CoerceMethodName = nameof(CoerceOpacity))]
public partial double Opacity { get; set; }

// Manual registration
public static readonly StyledProperty<double> OpacityProperty =
    AvaloniaProperty.Register<MyControl, double>(
        nameof(Opacity),
        defaultValue: 1.0,
        coerce: CoerceOpacity);

// Coercion logic
private static double CoerceOpacity(AvaloniaObject sender, double value)
{
    return Math.Clamp(value, 0.0, 1.0);
}
```

## Value precedence

Both WPF and Avalonia use a value precedence system to determine the effective value of a property. The general order (highest to lowest) is:

1. Animation
2. Local value
3. Style triggers / Style setters
4. Template parent
5. Inherited value
6. Default value

For a detailed breakdown of how Avalonia resolves property values, see the [Value Precedence](/docs/properties/value-precedence) page.

## Common gotchas

### No PropertyMetadata constructor with a default value

In WPF, you often write `new PropertyMetadata(someDefault)`. In Avalonia, there is no `PropertyMetadata` class. Default values are passed directly to `Register` using the `defaultValue:` named parameter.

### SetAndRaise replaces SetValue for DirectProperty

If you register a `DirectProperty`, you must use `SetAndRaise` in the CLR setter instead of `SetValue`. Calling `SetValue` on a `DirectProperty` will throw an exception.

```csharp
// Correct for DirectProperty
public string Status
{
    get => _status;
    private set => SetAndRaise(StatusProperty, ref _status, value);
}
```

### StyledProperty values live in the property system

Unlike `DirectProperty`, a `StyledProperty` does not use a backing field. Values are stored internally by the Avalonia property system. If you try to add a backing field and read from it, you will get stale data. Always use `GetValue` and `SetValue`.

### Use AddOwner instead of OverrideMetadata for shared properties

In WPF, you might call `OverrideMetadata` to reuse an existing `DependencyProperty` in a subclass with different metadata. In Avalonia, the equivalent pattern for sharing a property across unrelated types is `AddOwner`:

```csharp
public static readonly StyledProperty<IBrush?> BackgroundProperty =
    Border.BackgroundProperty.AddOwner<MyControl>();
```

This registers the same property on your control type, and you can optionally override the default value at the same time:

```csharp
public static readonly StyledProperty<IBrush?> BackgroundProperty =
    Border.BackgroundProperty.AddOwner<MyControl>(
        // Brushes values are typed as an interface, so they don't convert to
        // Optional<T> implicitly. Optional<T> is in the Avalonia.Data namespace.
        new StyledPropertyMetadata<IBrush?>(new Optional<IBrush?>(Brushes.Gray)));
```

With the [source generator](#source-generated-properties), `[GeneratedStyledProperty(AddOwnerFrom = typeof(Border))]` on a `partial` property is the equivalent of the first example. The second example needs manual registration, because `Brushes.Gray` isn't a constant.

## See also

- [Avalonia property system](/docs/properties)
- [Value precedence](/docs/properties/value-precedence)
- [Defining properties on custom controls](/docs/custom-controls/defining-properties)
- [Generated or manual registration](/docs/custom-controls/defining-properties#generated-or-manual-registration)
- [Source-generated properties](/docs/properties/source-generated-properties)
