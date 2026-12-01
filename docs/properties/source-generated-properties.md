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

To implement attribute properties, append them to your source generation declaration in the format of `[GeneratedStyledProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedStyledProperty(DefaultValue = 0.0)]
public partial double CornerRadius { get; set; }
```

| Property | Type | Description |
|---|---|---|
| `DefaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. |
| `Inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. |
| `ValidateMethodName` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). |
| `CoerceMethodName` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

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

To implement attribute properties, append them to your source generation declaration in the format of `[GeneratedDirectProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedDirectProperty(UnsetValue="Pending")]
public partial int Index { get; set; }
```

| Property | Type | Description |
|---|---|---|
| `UnsetValue` | `object?` | The property's value after it is cleared, for example with `ClearValue`. Does not set the initial value. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

### Read-only

To make a source-generated direct property read-only, use `private set` for the `set` accessor.

```csharp
public partial class MyControl : AvaloniaObject
{
    [GeneratedDirectProperty] // read only
    public partial string? CurrentStatus { get; private set; }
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

To implement attribute properties, append them to your source generation declaration in the format of `[GeneratedAttachedProperty(/* attribute properties */)]`, e.g.:

```csharp
[GeneratedAttachedProperty(
    DefaultValue = false,
    ValidateMethodName = nameof(ValidateIsDimmed),
    CoerceMethodName = nameof(CoerceIsDimmed))]
public static partial int GetOrder(Visual element);
```

| Property | Type | Description |
|---|---|---|
| `DefaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. |
| `Inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `ValidateMethodName` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). |
| `CoerceMethodName` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). |
| `AddOwnerFrom` | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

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

private static bool ValidateCornerRadius(int value)
    {
        // Validation logic
    }

private static int CoerceCornerRadius(AvaloniaObject sender, int value)
    {
        // Coercion logic
    }

```

## Generated source files

- The generator writes one file per containing class, named `[Namespace].[Class].AvaloniaProperties.g.cs`. For a nested class, the name includes each containing class. For a generic class, the class name is followed by an underscore and the number of type parameters, such as `Panel_1`.
- Each generated member uses the nullable annotation context of its declaration.
- Each generated field has an XML documentation comment, such as "Defines the `Name` property." Documentation comments on the partial declaration document the CLR property or method.
- To write the generated files to disk, set `EmitCompilerGeneratedFiles` to `true` in the project file. The files are written to `obj/[Configuration]/[TargetFramework]/generated/Avalonia.Generators/Avalonia.Generators.PropertyGenerator.AvaloniaPropertyIncrementalGenerator/`.

## Turning off the generator

The `AvaloniaPropertyGeneratorIsEnabled` MSBuild property turns the generator on or off for a project. It is `true` by default.

```xml
<PropertyGroup>
  <AvaloniaPropertyGeneratorIsEnabled>false</AvaloniaPropertyGeneratorIsEnabled>
</PropertyGroup>
```

When the generator is off, members marked with the attributes have no implementation, and the build fails with compiler error CS9248 or CS8795.

## Diagnostics

The analyzers included in the `Avalonia` package report these diagnostics for generated properties. The **Generated** column shows whether the generator still generates the member.

| ID | Severity | Reported when | Generated |
|---|---|---|---|
| AVP2001 | Error | A styled or direct property is declared in a class that doesn't derive from `AvaloniaObject`, or an attached property that sets `AddOwnerFrom` is declared in such a class. | No |
| AVP2002 | Error | `Inherits` or `ValidateMethodName` is combined with `AddOwnerFrom`, or a member has more than one of the generator attributes. | No |
| AVP2003 | Error | The `DefaultValue` or `UnsetValue` constant doesn't convert implicitly to the property type. This includes `null` for a non-nullable value type. | No |
| AVP2004 | Error | The `AddOwnerFrom` type, including its base classes, has no static `[Name]Property` member of the same kind and value type. | No |
| AVP2005 | Error | A method marked with `GeneratedAttachedProperty` doesn't have the required [shape](#syntax-2). | No |
| AVP2006 | Error | A `ValidateMethodName` or `CoerceMethodName` value doesn't resolve to a matching [callback method](#callback-methods). | Yes, without the callback, unless the name isn't a valid identifier |
| AVP2007 | Error | The member or a containing class isn't `partial`, or the language version is earlier than C# 13. | No |
| AVP2008 | Error | A property marked with `GeneratedStyledProperty` or `GeneratedDirectProperty` doesn't have the required [shape](#syntax). | No |
| AVP2100 | Warning | The property name ends with `Property`, so the generated field name ends with `PropertyProperty`. | Yes |
| AVP2101 | Warning | A styled property's `set` accessor has a more restrictive access modifier than the property. | Yes |
| AVP2102 | Hidden | A manually registered property could be converted to a generated property. Reported only for C# 13 or later. | Not applicable |

Two code fixes are available in IDEs that support Roslyn code fixes:

- **Make member and containing types partial** fixes AVP2007, except when the cause is the language version.
- **Add callback method** fixes AVP2006 by adding a method stub with the required signature.

### Diagnostics in command-line builds

When the generator doesn't generate a member, the compiler also reports the missing implementation: error CS9248 for a property, or error CS8795 for an attached property's `Get` method. A command-line build doesn't report analyzer diagnostics while it has compiler errors, so it can show only CS9248 or CS8795 without the AVP diagnostic that explains the cause. An IDE that runs analyzers as you edit can still show the AVP diagnostic.

### Related compiler errors

| Error | Cause |
|---|---|
| CS0102 | In C# 13, the class already has a field with the name of the generated backing field. |
| CS0182 | An attribute property, such as `DefaultValue`, is set to a value that isn't a compile-time constant. |
| CS0751 | The containing class isn't `partial`. |
| CS8050 | A direct property has a property initializer in C# 13. |
| CS8703 | The language version is C# 12 or earlier. |
| CS8795 | An attached property's `Get` method wasn't generated. See [Diagnostics in command-line builds](#diagnostics-in-command-line-builds). |
| CS9248 | A styled or direct property wasn't generated. See [Diagnostics in command-line builds](#diagnostics-in-command-line-builds). |
| CS9249 | A generated property has accessor bodies. |

## See also

- [Defining properties for custom controls](/docs/custom-controls/defining-properties): Declare styled, direct and attached properties, with or without the source generator.
- [WPF properties migration](/docs/migration/wpf/properties): Map WPF dependency properties to Avalonia properties.
- [Metadata and callbacks](/docs/properties/metadata-and-callbacks): Default values, coercion, validation and change notifications.
- [`GeneratedStyledPropertyAttribute`](/api/avalonia/generatedstyledpropertyattribute), [`GeneratedDirectPropertyAttribute`](/api/avalonia/generateddirectpropertyattribute) and [`GeneratedAttachedPropertyAttribute`](/api/avalonia/generatedattachedpropertyattribute): API reference.
