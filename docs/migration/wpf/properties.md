---
id: properties
title: Properties
description: Migrate WPF DependencyProperty code to Avalonia styled, direct and attached properties, including source-generated properties.
doc-type: migration
---

Avalonia's property system is conceptually similar to WPF's `DependencyProperty` system but uses a cleaner, strongly-typed generic API. If you are familiar with WPF dependency properties, you will find most of the same concepts in Avalonia: styling, data binding, animation, value inheritance, and default values all work through the property system. The main differences are in registration syntax and how you respond to property changes. Since Avalonia 12.2, a source generator can also write most of the registration code for you. See [Source-generated properties](#source-generated-properties).

## Property types comparison

WPF has a single `DependencyProperty` class used for all scenarios. Avalonia splits this into three distinct types, each optimized for a specific use case. All three share a common base class, `AvaloniaProperty`.

| WPF | Avalonia | When to Use |
|---|---|---|
| `DependencyProperty` | `StyledProperty` | Properties that participate in styling, animation, and value inheritance |
| `DependencyProperty` (read-only) | `DirectProperty` | Read-only properties, performance-sensitive properties, or properties that wrap a CLR backing field |
| `DependencyProperty.RegisterAttached` | `AttachedProperty` | Properties set on child elements (for example, `Grid.Row`, `DockPanel.Dock`) |

## Registration

### StyledProperty

In WPF, you register a `DependencyProperty` with a static field and a call to `DependencyProperty.Register`. In Avalonia, you use `AvaloniaProperty.Register<TOwner, TValue>` instead.

**WPF:**

```csharp
public class MyControl : Control
{
    public static readonly DependencyProperty BackgroundProperty =
        DependencyProperty.Register(
            nameof(Background),
            typeof(Brush),
            typeof(MyControl),
            new PropertyMetadata(Brushes.Transparent));

    public Brush Background
    {
        get => (Brush)GetValue(BackgroundProperty);
        set => SetValue(BackgroundProperty, value);
    }
}
```

**Avalonia:**

```csharp
public class MyControl : Control
{
    public static readonly StyledProperty<IBrush> BackgroundProperty =
        AvaloniaProperty.Register<MyControl, IBrush>(
            nameof(Background),
            defaultValue: Brushes.Transparent);

    public IBrush Background
    {
        get => GetValue(BackgroundProperty);
        set => SetValue(BackgroundProperty, value);
    }
}
```

Notice that Avalonia uses generics to avoid casting in the `GetValue` call, and the default value is passed as a named parameter rather than through a metadata object.

### DirectProperty

A `DirectProperty` reads and writes directly from a CLR backing field instead of going through the Avalonia property system's value store. This makes it useful for read-only properties or properties where you want maximum performance. There is no direct WPF equivalent; the closest comparison is a read-only `DependencyProperty`.

```csharp
public class MyControl : Control
{
    public static readonly DirectProperty<MyControl, string> StatusProperty =
        AvaloniaProperty.RegisterDirect<MyControl, string>(
            nameof(Status),
            o => o.Status);

    private string _status = "Ready";

    public string Status
    {
        get => _status;
        private set => SetAndRaise(StatusProperty, ref _status, value);
    }
}
```

Key points:
- Use `SetAndRaise` instead of `SetValue` to update the backing field and raise change notifications.
- The getter accessor lambda (`o => o.Status`) is required so the property system can read the current value.

### AttachedProperty

Attached properties work the same way conceptually. In WPF you use `DependencyProperty.RegisterAttached`; in Avalonia you use `AvaloniaProperty.RegisterAttached`.

**WPF:**

```csharp
public class DockPanel : Panel
{
    public static readonly DependencyProperty DockProperty =
        DependencyProperty.RegisterAttached(
            "Dock",
            typeof(Dock),
            typeof(DockPanel),
            new PropertyMetadata(Dock.Left));

    public static Dock GetDock(DependencyObject element)
        => (Dock)element.GetValue(DockProperty);

    public static void SetDock(DependencyObject element, Dock value)
        => element.SetValue(DockProperty, value);
}
```

**Avalonia:**

```csharp
public class DockPanel : Panel
{
    public static readonly AttachedProperty<Dock> DockProperty =
        AvaloniaProperty.RegisterAttached<DockPanel, Control, Dock>(
            "Dock",
            defaultValue: Dock.Left);

    public static Dock GetDock(Control element)
        => element.GetValue(DockProperty);

    public static void SetDock(Control element, Dock value)
        => element.SetValue(DockProperty, value);
}
```

### Source-generated properties

_Available since Avalonia 12.2_

WPF has no built-in way to generate dependency property code. In Avalonia, you can declare a property as a `partial` member marked with an attribute, and the Avalonia property source generator writes the static field and the CLR accessors when you build. You can use generated and manually registered properties in the same class, so you can convert properties one at a time.

The following WPF property has a default value and a coercion callback:

**WPF:**

```csharp
public class RatingControl : Control
{
    public static readonly DependencyProperty MaxStarsProperty =
        DependencyProperty.Register(
            nameof(MaxStars),
            typeof(int),
            typeof(RatingControl),
            new PropertyMetadata(5, null, CoerceMaxStars));

    public int MaxStars
    {
        get => (int)GetValue(MaxStarsProperty);
        set => SetValue(MaxStarsProperty, value);
    }

    private static object CoerceMaxStars(DependencyObject d, object value)
        => Math.Max(1, (int)value);
}
```

**Avalonia (source-generated):**

```csharp
public partial class RatingControl : Control
{
    [GeneratedStyledProperty(DefaultValue = 5, CoerceMethodName = nameof(CoerceMaxStars))]
    public partial int MaxStars { get; set; }

    private static int CoerceMaxStars(AvaloniaObject sender, int value)
        => Math.Max(1, value);
}
```

The registration details move into the attribute, and the coercion method becomes strongly typed. The generator still adds a `MaxStarsProperty` field, so code elsewhere that refers to `MaxStarsProperty` keeps working.

The other property types follow the same pattern. These are the generated equivalents of the `Status` and `Dock` examples earlier on this page:

```csharp
public partial class MyControl : Control
{
    // Read-only, because the setter is private. The initializer requires C# 14.
    [GeneratedDirectProperty]
    public partial string Status { get; private set; } = "Ready";
}

public partial class DockPanel : Panel
{
    // The generator also adds SetDock.
    [GeneratedAttachedProperty(DefaultValue = Dock.Left)]
    public static partial Dock GetDock(Control element);
}
```

The following table shows where each part of a WPF registration goes. The metadata options are `FrameworkPropertyMetadataOptions` flags:

| WPF | Generated Avalonia property |
|---|---|
| `DependencyProperty.Register` | `[GeneratedStyledProperty]` on a `partial` property |
| `DependencyProperty.RegisterReadOnly` | `[GeneratedDirectProperty]` on a `partial` property with a `private` setter |
| `DependencyProperty.RegisterAttached` | `[GeneratedAttachedProperty]` on a `static partial` method named `Get[PropertyName]` |
| `DependencyProperty.AddOwner` | `AddOwnerFrom` |
| Default value in `PropertyMetadata` | `DefaultValue`, which only accepts compile-time constants |
| `CoerceValueCallback` | `CoerceMethodName` |
| `ValidateValueCallback` | `ValidateMethodName` |
| The `Inherits` metadata option | `Inherits = true` |
| The `BindsTwoWayByDefault` metadata option | `DefaultBindingMode = BindingMode.TwoWay` |
| The `AffectsRender`, `AffectsMeasure` and `AffectsArrange` metadata options | No attribute property. Call `AffectsRender<T>`, `AffectsMeasure<T>` or `AffectsArrange<T>` in the control's static constructor. |
| `PropertyChangedCallback` | No attribute property. See [Property changed callbacks](#property-changed-callbacks). |

Some WPF properties need manual registration instead:

- **Defaults that aren't constants.** Attribute arguments must be constants, so a default such as `Brushes.Transparent` (from the `Background` example earlier on this page) or `new Thickness(4)` can't go in `DefaultValue`.
- **Logic in the CLR accessors.** The generator writes the accessors, so you can't add code to them. A direct property whose setter checks or changes the value needs manual registration.

:::note
The source generator needs C# 13 or later. Projects that target .NET 8 use C# 12 by default, so set `LangVersion` to `13` or later in the project file. For all the requirements, every attribute option and diagnostic, and how to turn the generator off, see [Source-generated properties](/docs/properties/source-generated-properties).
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

Neither approach depends on how the property is registered. The [source generator](#source-generated-properties) attributes have no change callback option, so use one of these approaches with generated properties too.

## Default values

In WPF, default values are supplied through a `PropertyMetadata` object:

```csharp
new PropertyMetadata(defaultValue: Brushes.White)
```

In Avalonia, the default value is a named parameter on the `Register` method:

```csharp
AvaloniaProperty.Register<MyControl, IBrush>(
    nameof(Background),
    defaultValue: Brushes.White);
```

With the [source generator](#source-generated-properties), set the `DefaultValue` attribute property instead, for example `[GeneratedStyledProperty(DefaultValue = 1.0)]`. It only accepts compile-time constants, such as numbers, strings, `bool` values, enum values and `null`. A default such as `Brushes.White` needs manual registration.

If you need to override the default value in a derived class, use `OverrideDefaultValue` in the static constructor of the subclass:

```csharp
static MyDerivedControl()
{
    BackgroundProperty.OverrideDefaultValue<MyDerivedControl>(Brushes.Black);
}
```

This also works when the base class uses a generated property. Only call `OverrideDefaultValue` for a derived class. Calling it in the static constructor of the class that registers the property fails at run time, because that class's metadata is already set.

## Value coercion

In WPF, you supply a `CoerceValueCallback` in the `PropertyMetadata`:

```csharp
new PropertyMetadata(0.0, null, CoerceOpacity)
```

In Avalonia, pass a `coerce` function when registering the property:

```csharp
public static readonly StyledProperty<double> OpacityProperty =
    AvaloniaProperty.Register<MyControl, double>(
        nameof(Opacity),
        defaultValue: 1.0,
        coerce: CoerceOpacity);

private static double CoerceOpacity(AvaloniaObject sender, double value)
{
    return Math.Clamp(value, 0.0, 1.0);
}
```

The coercion function receives the `AvaloniaObject` instance and the proposed value, and returns the corrected value.

With the [source generator](#source-generated-properties), keep the same method and name it in the attribute, for example `[GeneratedStyledProperty(DefaultValue = 1.0, CoerceMethodName = nameof(CoerceOpacity))]`.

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
