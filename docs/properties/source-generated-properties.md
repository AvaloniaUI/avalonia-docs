---
id: source-generated-properties
title: Source-generated properties
description: Reference page for Avalonia source generator attributes, the code they generate, their requirements and their build diagnostics.
doc-type: reference
---

The Avalonia property source generator automatically turns a `partial` member into an Avalonia property. The source generator is included with the core `Avalonia` package.

This page is the technical reference for the property source generator, listing attributes, generated code and diagnostics. For task-based guidance on working with properties, see [Defining properties](/docs/custom-controls/defining-properties#generated-or-manual-registration). For how to migrating properties from a WPF project, see [WPF properties migration](/docs/migration/wpf/properties#source-generated-properties).

## Basic usage

At build time, the source generator automatically creates properties from `partial` members marked as one of the following:

- `GeneratedStyledProperty` for [styled properties](/docs/custom-controls/defining-properties#styled-properties)
- `GeneratedDirectProperty` for [direct properties](/docs/custom-controls/defining-properties#direct-properties)
- `GeneratedAttachedProperty` for [attached properties](/docs/custom-controls/defining-properties#attached-properties)

The generator writes one new file per containing class, in the format of `[Namespace].[Class].AvaloniaProperties.g.cs`. For example, if your namespace `MyApp` has a custom control `MyControl` containing three custom properties, the generated code of all three properties are written to `MyApp.MyControl.AvaloniaProperties.g.cs`. You can save copies of the generated files by setting `EmitCompilerGeneratedFiles` to `true` in the `.csproj` file.

## Requirements

- **Avalonia version:** 12.2.x or later.
- **C# version:** 13 or later.*
- **`partial` modifier:** On the property or method, as well as its containing class.
- **Containing class:** Styled and direct properties require a class derived from [`AvaloniaObject`](/api/avalonia/avaloniaobject). Attached properties can use any class.
- **Generator enabled:** The `AvaloniaPropertyGeneratorIsEnabled` MSBuild property must be `true`. It is enabled by default. If desired, you can [disable the generator](#turning-off-the-generator).

\* The default C# version depends on your .NET target, e.g., .NET 8 uses C# 12 by default. To use a different C# version, set `LangVersion` in the `.csproj` file.

## Generated styled properties

The `GeneratedStyledPropertyAttribute` class generates a [`StyledProperty<T>`](/api/avalonia/styledproperty-1) registration.

<Tabs>

<TabItem value="declaration" label="Declaration">

```csharp
using Avalonia;

...

public partial class MyControl : AvaloniaObject
{
    [GeneratedStyledProperty]
    public partial double CornerRadius { get; set; }
}
```

</TabItem>

<TabItem value="generated" label="Generated property">

```csharp
partial class MyControl
{
#nullable enable annotations
    /// <summary>
    /// Defines the <see cref="CornerRadius"/> property.
    /// </summary>
    public static readonly global::Avalonia.StyledProperty<double> CornerRadiusProperty =
        global::Avalonia.AvaloniaProperty.Register<global::SourceGeneratedProperties.ViewModels.MyControl, double>(nameof(CornerRadius));

    public partial double CornerRadius
    {
        get => GetValue(CornerRadiusProperty);
        set => SetValue(CornerRadiusProperty, value);
    }
#nullable restore annotations
}
```

</TabItem>

</Tabs>

### Attribute properties

`GeneratedStyledPropertyAttribute` attribute properties are equivalent to the optional parameters of the [`Register` method](/api/avalonia/avaloniaproperty#register-method), which you use if registering the property manually.

To implement them, append them to your source generation declaration in the format of `[GeneratedStyledProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedStyledProperty(DefaultValue = 0.0)]
public partial double CornerRadius { get; set; }
```

| Property | Type | Description | Equivalent parameter |
|---|---|---|---|
| `DefaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. | `defaultValue` |
| `Inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. | `inherits` |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. | `defaultBindingMode` |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. | `enableDataValidation` |
| `ValidateMethodName` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). | `validate` |
| `CoerceMethodName` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). | `coerce` |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) |

## Generated direct properties

The `GeneratedDirectPropertyAttribute` class generates a [`DirectProperty<TOwner, T>`](/api/avalonia/directproperty-2) registration and backing field.

<Tabs>

<TabItem value="declaration" label="Declaration">

```csharp
using Avalonia;

...

public partial class MyControl : AvaloniaObject
{
    [GeneratedDirectProperty]
    public partial string? Status { get; set; }
}
```

</TabItem>

<TabItem value="generated" label="Generated property">

```csharp
partial class MyControl
{
#nullable enable annotations
    /// <summary>
    /// Defines the <see cref="Status"/> property.
    /// </summary>
    public static readonly global::Avalonia.DirectProperty<global::SourceGeneratedProperties.ViewModels.MyControl, string?> StatusProperty =
        global::Avalonia.AvaloniaProperty.RegisterDirect<global::SourceGeneratedProperties.ViewModels.MyControl, string?>(nameof(Status), static o => o.Status,
static (o, v) => o.Status = v);

    public partial string? Status
    {
        get => field;
        set => SetAndRaise(StatusProperty, ref field, value);
    }
#nullable restore annotations
}
```

</TabItem>

</Tabs>

### Attribute properties

`GeneratedDirectPropertyAttribute` attribute properties are equivalent to the optional parameters of the [`RegisterDirect` method](/api/avalonia/avaloniaproperty#registerdirect-method), which you use if registering the property manually.

To implement them, append them to your source generation declaration in the format of `[GeneratedDirectProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedDirectProperty(UnsetValue="Pending")]
public partial int Status { get; set; }
```

| Property | Type | Description | Equivalent parameter |
|---|---|---|---|
| `UnsetValue` | `object?` | The property's value after it is cleared, for example with `ClearValue`. Does not set the initial value, which is determined by the [property initializer](#initial-value). | `unsetValue` |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. | `defaultBindingMode` |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. | `enableDataValidation` |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) |

### Read-only

To make a source-generated direct property read-only, use `private set` for the `set` accessor.

```csharp
public partial class MyControl : AvaloniaObject
{
    [GeneratedDirectProperty] // read only
    public partial bool IsActive { get; private set; }
}
```

### Initial value

Add a property initializer after the `get` and `set` accessors to give the property an initial value.

```csharp
public partial class MyControl : AvaloniaObject
{
    [GeneratedDirectProperty]
    public partial string? Status { get; set; } = "Ready"; // initial value is "Ready"
}
```

## Generated attached properties

The `GeneratedAttachedPropertyAttribute` class generates an [`AttachedProperty<T>`](/api/avalonia/attachedproperty-1) registration, along with `Get` and `Set` methods.

Unlike [styled](#generated-styled-properties) and [direct](#generated-direct-properties) property generations, attached property generation requires a `static partial` method whose name is prefixed with `Get`. The example below demonstrates this convention with a `GetIsDimmed` attached property. This method name is extrapolated to give the `IsDimmed` property, the `IsDimmedProperty` field and the `SetIsDimmed` method.

<Tabs>

<TabItem value="declaration" label="Declaration">

```csharp
using Avalonia;

...

public partial class MyControl : AvaloniaObject
{
    [GeneratedAttachedProperty]
    public static partial bool GetIsDimmed(Control element);
}
```

</TabItem>

<TabItem value="generated" label="Generated property">

```csharp
partial class MyControl
{
#nullable enable annotations
    /// <summary>
    /// Defines the <c>IsDimmed</c> attached property.
    /// </summary>
    public static readonly global::Avalonia.AttachedProperty<bool> IsDimmedProperty =
        global::Avalonia.AvaloniaProperty.RegisterAttached<global::Avalonia.Controls.Control, bool>("IsDimmed", typeof(global::MyApp.DimExtensions));

    public static partial bool GetIsDimmed(global::Avalonia.Controls.Control element)
        => element.GetValue(IsDimmedProperty);

    /// <summary>
    /// Sets the value of the <see cref="IsDimmedProperty"/> attached property on the specified object.
    /// </summary>
    public static void SetIsDimmed(global::Avalonia.Controls.Control element, bool value)
        => element.SetValue(IsDimmedProperty, value);
#nullable restore annotations
}
```

</TabItem>

</Tabs>

### Attribute properties

`GeneratedAttachedPropertyAttribute` attribute properties are equivalent to the optional parameters of the [`RegisterAttached` method](/api/avalonia/avaloniaproperty#registerattached-overloads), which you use if registering the property manually.

To implement them, append them to your source generation declaration in the format of `[GeneratedAttachedProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedAttachedProperty(
    DefaultValue = false,
    ValidateMethodName = nameof(ValidateIsDimmed),
    CoerceMethodName = nameof(CoerceIsDimmed))]
public static partial int GetOrder(Visual element);
```

| Property | Type | Description | Equivalent parameter |
|---|---|---|---|
| `DefaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. | `defaultValue` |
| `Inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. | `inherits` |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. | `defaultBindingMode` |
| `ValidateMethodName` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). | `validate` |
| `CoerceMethodName` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). | `coerce` |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) |

## Validate and coerce callbacks

[Styled](#generated-styled-properties) and [attached](#generated-attached-properties) property generations can have validation and coercion methods. `ValidateMethodName` and `CoerceMethodName` name the respective static methods that the generator passes to the registration.

| Callback | Required signature |
|---|---|
| Validation | `static bool Method(T value)` |
| Coercion | `static T Method(AvaloniaObject sender, T value)` |

```csharp
[GeneratedStyledProperty(
    ValidateMethodName = nameof(ValidateCornerRadius),
    CoerceMethodName = nameof(CoerceCornerRadius))]

private static bool ValidateCornerRadius(int value) => // Validation logic

private static int CoerceCornerRadius(AvaloniaObject sender, int value) => // Coercion logic
```

## Turning off the source generator

To disable the property source generator, set `AvaloniaPropertyGeneratorIsEnabled` to `false` in your `.csproj` file. It is `true` by default.

```xml
<PropertyGroup>
  <AvaloniaPropertyGeneratorIsEnabled>false</AvaloniaPropertyGeneratorIsEnabled>
</PropertyGroup>
```

## Diagnostics

The analyzers included in the `Avalonia` package report the following diagnostics for generated properties.

| ID | Severity | Reported when | Generated |
|---|---|---|---|
| AVP2001 | Error | A styled or direct property is declared in a class that does not derive from `AvaloniaObject`, or<br /><br />An attached property that sets `AddOwnerFrom` is declared in a class that does not derive from `AvaloniaObject`. | No |
| AVP2002 | Error | `Inherits` or `ValidateMethodName` is combined with `AddOwnerFrom`. | No |
| AVP2003 | Error | The `DefaultValue` or `UnsetValue` is incompatible with the property type. This includes `null` for a non-nullable type. | No |
| AVP2004 | Error | The `AddOwnerFrom` type has no static `[Name]Property` member of the same kind and value type. | No |
| AVP2005 | Error | A method marked with `GeneratedAttachedProperty` does not follow the [required convention](#generated-attached-properties). | No |
| AVP2006 | Error | A `ValidateMethodName` or `CoerceMethodName` value does not resolve to a matching [callback method](#callback-methods). | Yes, without the callback |
| AVP2007 | Error | The member or a containing class isn't `partial`, or the language version is earlier than C# 13. | No |
| AVP2008 | Error | A property marked with [`GeneratedStyledProperty`](#generated-styled-properties) or [`GeneratedDirectProperty`](#generated-direct-properties) does not follow the required conventions. | No |
| AVP2100 | Warning | The property name ends with `Property`. This means the generated field name ends with `PropertyProperty`. | Yes |
| AVP2101 | Warning | A styled property's `set` accessor has a more restrictive access modifier than the property. | Yes |
| AVP2102 | Hidden | A manually registered property could be converted to a generated property. | Not applicable |

:::caution
Command-line builds may not report these analyzer diagnostics. Instead, you may receive only a C# compiler diagnostic. For details of `CS` diagnostics, see the [.NET documentation](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/compiler-messages/feature-version-errors).
:::

## See also

- [Defining properties for custom controls](/docs/custom-controls/defining-properties): Declare styled, direct and attached properties, with or without the source generator.
- [WPF properties migration](/docs/migration/wpf/properties): Map WPF dependency properties to Avalonia properties.
- [Metadata and callbacks](/docs/properties/metadata-and-callbacks): Default values, coercion, validation and change notifications.
- [`GeneratedStyledPropertyAttribute` API reference](/api/avalonia/generatedstyledpropertyattribute)
- [`GeneratedDirectPropertyAttribute` API reference](/api/avalonia/generateddirectpropertyattribute)
- [`GeneratedAttachedPropertyAttribute` API reference](/api/avalonia/generatedattachedpropertyattribute)
