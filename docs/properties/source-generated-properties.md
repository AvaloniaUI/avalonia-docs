---
id: source-generated-properties
title: Source-generated properties
description: Reference for the Avalonia property source generator attributes, the code they generate, their requirements and their build diagnostics.
doc-type: reference
---

_Available since Avalonia 12.2_

The Avalonia property source generator turns a `partial` member marked with [`GeneratedStyledProperty`](/api/avalonia/generatedstyledpropertyattribute), [`GeneratedDirectProperty`](/api/avalonia/generateddirectpropertyattribute) or [`GeneratedAttachedProperty`](/api/avalonia/generatedattachedpropertyattribute) into an Avalonia property registration and its accessors. The generator runs at build time and is included in the `Avalonia` package.

This page describes each attribute, the code it generates, and the diagnostics that its analyzers report. For a task-based guide, see [Defining properties](/docs/custom-controls/defining-properties#generated-or-manual-registration). To map WPF dependency properties to generated properties, see [WPF properties migration](/docs/migration/wpf/properties#source-generated-properties).

## Requirements

| Requirement | Details |
|---|---|
| Avalonia version | 12.2 or later. |
| C# version | 13 or later. See [Language versions](#language-versions). |
| `partial` modifier | Required on the property or method, and on its containing class. For a nested class, every containing class must also be `partial`. |
| Containing class | For styled and direct properties, a class that derives from [`AvaloniaObject`](/api/avalonia/avaloniaobject). For attached properties, any class, including a `static` class. An attached property that sets `AddOwnerFrom` needs a class that derives from `AvaloniaObject`. |
| Generator setting | The `AvaloniaPropertyGeneratorIsEnabled` MSBuild property, which is `true` by default. See [Turning off the generator](#turning-off-the-generator). |

### Language versions

| C# version | Behavior |
|---|---|
| 12 or earlier | Not supported. The `partial` modifier on a property is compiler error CS8703, and the analyzer reports AVP2007. |
| 13 | Supported. A direct property gets a private backing field named after the property, such as `_status` for `Status`. A direct property can't have a property initializer (CS8050). |
| 14 or later | Supported. A direct property uses the `field` keyword for its backing field, and a property initializer sets its initial value. |

The default C# version depends on the target framework: C# 12 for .NET 8, C# 13 for .NET 9, and C# 14 for .NET 10. To use a later version, set `LangVersion` in the project file.

## GeneratedStyledPropertyAttribute

Generates a [`StyledProperty<T>`](/api/avalonia/styledproperty-1) registration.

### Syntax

```csharp
[GeneratedStyledProperty(/* attribute properties */)]
public partial T Name { get; set; }
```

The attribute applies to a `partial` instance property that has a `get` accessor and a `set` accessor. The property can't be `static`, an indexer or init-only, and can't return by reference. Its type can't be a ref struct or a pointer type. The `set` accessor can have a more restrictive access modifier, such as `private set`.

### Attribute properties

| Property | Type | Description |
|---|---|---|
| `DefaultValue` | `object?` | The default value. Must be a compile-time constant that converts implicitly to `T`. When not set, the default is the default value of `T`. Corresponds to the `defaultValue` parameter of `AvaloniaProperty.Register`. |
| `Inherits` | `bool` | Whether descendant elements [inherit the value](/docs/properties/property-value-inheritance). `false` by default. Corresponds to `inherits`. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The default binding mode. When not set, the property uses `BindingMode.OneWay`. Corresponds to `defaultBindingMode`. |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. Corresponds to `enableDataValidation`. |
| `ValidateMethodName` | `string?` | The name of a validation method. See [Callback methods](#callback-methods). Corresponds to `validate`. |
| `CoerceMethodName` | `string?` | The name of a coercion method. See [Callback methods](#callback-methods). Corresponds to `coerce`. |
| `AddOwnerFrom` | `Type?` | A type that defines a styled property named `[Name]Property` with the value type `T`. When set, the containing class is added as an owner of that property instead of registering a new one. |

### Generated code

For a styled property `Name` of type `T` declared in the class `Owner`, the generator adds these members:

- A `static readonly StyledProperty<T>` field named `NameProperty`, with the same access modifier as the property. It is initialized by `AvaloniaProperty.Register<Owner, T>(nameof(Name), ...)`, which receives only the attribute properties that are set. With `AddOwnerFrom`, it is initialized by `Source.NameProperty.AddOwner<Owner>(...)` instead.
- The accessor bodies `get => GetValue(NameProperty);` and `set => SetValue(NameProperty, value);`. A restricted `set` accessor keeps its access modifier.

The following declaration:

```csharp title="RatingControl.cs"
public partial class RatingControl : Control
{
    [GeneratedStyledProperty(
        ValidateMethodName = nameof(ValidateRating),
        CoerceMethodName = nameof(CoerceRating))]
    public partial int Rating { get; set; }

    private static bool ValidateRating(int value) => value >= 0;

    private static int CoerceRating(AvaloniaObject sender, int value) => Math.Min(value, 5);
}
```

Generates these members (the namespace and class wrapper are omitted):

```csharp title="MyApp.RatingControl.AvaloniaProperties.g.cs"
#nullable enable annotations
/// <summary>
/// Defines the <see cref="Rating"/> property.
/// </summary>
public static readonly global::Avalonia.StyledProperty<int> RatingProperty =
    global::Avalonia.AvaloniaProperty.Register<global::MyApp.RatingControl, int>(nameof(Rating), validate: ValidateRating, coerce: CoerceRating);

public partial int Rating
{
    get => GetValue(RatingProperty);
    set => SetValue(RatingProperty, value);
}
#nullable restore annotations
```

### Remarks

- A constant default value is converted to the property type in the generated code. For example, `DefaultValue = 100` on a `double` property generates `defaultValue: (double)(100)`.
- With `AddOwnerFrom`, the values of `DefaultValue`, `DefaultBindingMode`, `CoerceMethodName` and `EnableDataValidation` are passed to `AddOwner` as a `StyledPropertyMetadata<T>`, which overrides the metadata for the containing class. `Inherits` and `ValidateMethodName` are fixed by the original registration, so combining either one with `AddOwnerFrom` is error AVP2002.
- A restricted `set` accessor only restricts the CLR property. The value can still be set through `SetValue`, styles and bindings, and the analyzer reports warning AVP2101. For a read-only property, use `GeneratedDirectProperty`.
- The attribute has no change callback. To respond to changes, override `OnPropertyChanged` or register a class handler. See [Responding to property changes](/docs/properties/metadata-and-callbacks#responding-to-property-changes).
- A default value that isn't a constant can't be set with the attribute. A derived class can still call `OverrideDefaultValue` in its static constructor. Calling `OverrideDefaultValue` for the declaring class itself fails during type initialization with an `InvalidOperationException`, because the registration has already set the metadata for that class.

## GeneratedDirectPropertyAttribute

Generates a [`DirectProperty<TOwner, T>`](/api/avalonia/directproperty-2) registration and a backing field.

### Syntax

```csharp
[GeneratedDirectProperty(/* attribute properties */)]
public partial T Name { get; set; }
```

The property shape rules are the same as for [`GeneratedStyledPropertyAttribute`](#syntax). A `set` accessor with a more restrictive access modifier, such as `private set`, makes the property read-only.

### Attribute properties

| Property | Type | Description |
|---|---|---|
| `UnsetValue` | `object?` | The value of the property after it is cleared, for example with `ClearValue`. Must be a compile-time constant that converts implicitly to `T`. Corresponds to the `unsetValue` parameter of `AvaloniaProperty.RegisterDirect`. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The default binding mode. When not set, the property uses `BindingMode.OneWay`. Corresponds to `defaultBindingMode`. |
| `EnableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. Corresponds to `enableDataValidation`. |
| `AddOwnerFrom` | `Type?` | A type that defines a direct property named `[Name]Property` with the value type `T`. When set, the containing class is added as an owner of that property instead of registering a new one. |

### Generated code

For a direct property `Name` of type `T` declared in the class `Owner`, the generator adds these members:

- A `static readonly DirectProperty<Owner, T>` field named `NameProperty`, with the same access modifier as the property. It is initialized by `AvaloniaProperty.RegisterDirect<Owner, T>(nameof(Name), getter, setter, ...)`. The setter delegate is left out when the `set` accessor has a restricted access modifier, which makes the property read-only. With `AddOwnerFrom`, it is initialized by `Source.NameProperty.AddOwner<Owner>(getter, setter, ...)` instead.
- A backing field. In C# 14 or later, this is the `field` keyword. In C# 13, it is a private field named `_name`.
- The accessor bodies `get => field;` and `set => SetAndRaise(NameProperty, ref field, value);`.

The following declaration:

```csharp title="MyControl.cs"
public partial class MyControl : Control
{
    [GeneratedDirectProperty]
    public partial string? Status { get; set; }
}
```

Generates these members in C# 14 (the namespace and class wrapper are omitted):

```csharp title="MyApp.MyControl.AvaloniaProperties.g.cs"
#nullable enable annotations
/// <summary>
/// Defines the <see cref="Status"/> property.
/// </summary>
public static readonly global::Avalonia.DirectProperty<global::MyApp.MyControl, string?> StatusProperty =
    global::Avalonia.AvaloniaProperty.RegisterDirect<global::MyApp.MyControl, string?>(nameof(Status), static o => o.Status, static (o, v) => o.Status = v);

public partial string? Status
{
    get => field;
    set => SetAndRaise(StatusProperty, ref field, value);
}
#nullable restore annotations
```

### Remarks

- The initial value comes from a property initializer, such as `= "Ready"`, which requires C# 14. `UnsetValue` doesn't set the initial value.
- Direct properties don't support validation or coercion callbacks.
- The generated accessors can't contain other code. Giving a generated property accessor bodies is compiler error CS9249. A property whose setter checks or changes the value needs manual registration.
- In C# 13, a field that has the same name as the generated backing field causes compiler error CS0102 in the generated code.

## GeneratedAttachedPropertyAttribute

Generates an [`AttachedProperty<T>`](/api/avalonia/attachedproperty-1) registration, the body of the `Get` method, and a `Set` method.

### Syntax

```csharp
[GeneratedAttachedProperty(/* attribute properties */)]
public static partial T GetName(THost element);
```

The attribute applies to a `static partial` method whose name is `Get` followed by the property name. The method has exactly one parameter, passed by value, whose type derives from `AvaloniaObject`. The method returns a value, not by reference, and can't be generic.

### Attribute properties

| Property | Type | Description |
|---|---|---|
| `DefaultValue` | `object?` | The default value. Must be a compile-time constant that converts implicitly to `T`. When not set, the default is the default value of `T`. Corresponds to the `defaultValue` parameter of `AvaloniaProperty.RegisterAttached`. |
| `Inherits` | `bool` | Whether descendant elements [inherit the value](/docs/properties/property-value-inheritance). `false` by default. Corresponds to `inherits`. |
| `DefaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The default binding mode. When not set, the property uses `BindingMode.OneWay`. Corresponds to `defaultBindingMode`. |
| `ValidateMethodName` | `string?` | The name of a validation method. See [Callback methods](#callback-methods). Corresponds to `validate`. |
| `CoerceMethodName` | `string?` | The name of a coercion method. See [Callback methods](#callback-methods). Corresponds to `coerce`. |
| `AddOwnerFrom` | `Type?` | A type that defines an attached property named `[Name]Property` with the value type `T`. When set, the containing class is added as an owner of that property instead of registering a new one. |

### Generated code

For a method `GetName` that returns `T` and takes a `THost` parameter, declared in the class `Owner`, the generator adds these members:

- A `static readonly AttachedProperty<T>` field named `NameProperty`, with the same access modifier as the method. It is initialized by `AvaloniaProperty.RegisterAttached<Owner, THost, T>("Name", ...)`. When `Owner` is a `static` class, it is initialized by `AvaloniaProperty.RegisterAttached<THost, T>("Name", typeof(Owner), ...)` instead, because a static class can't be a type argument. With `AddOwnerFrom`, it is initialized by `Source.NameProperty.AddOwner<Owner>(...)`.
- The body of `GetName`, which calls `GetValue(NameProperty)` on the parameter.
- A `SetName(THost element, T value)` method with the same access modifier, which calls `SetValue(NameProperty, value)` on the element.

The following declaration:

```csharp title="DimExtensions.cs"
public static partial class DimExtensions
{
    [GeneratedAttachedProperty]
    public static partial bool GetIsDimmed(Control element);
}
```

Generates these members (the namespace and class wrapper are omitted):

```csharp title="MyApp.DimExtensions.AvaloniaProperties.g.cs"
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
```

### Remarks

- The parameter type, `THost`, determines which objects the property can be set on.
- The property name comes from the method name. `GetIsDimmed` defines the property `IsDimmed`, the field `IsDimmedProperty` and the method `SetIsDimmed`.
- XAML sets a generated attached property in the same way as a manually registered one, for example `local:DimExtensions.IsDimmed="True"`.
- With `AddOwnerFrom`, the containing class must derive from `AvaloniaObject`, because `AddOwner` requires it. Otherwise, the analyzer reports error AVP2001.

## Callback methods

`ValidateMethodName` and `CoerceMethodName` name a static method that the generator passes to the registration.

| Callback | Required signature |
|---|---|
| Validation | `static bool Method(T value)` |
| Coercion | `static T Method(AvaloniaObject sender, T value)` |

The generator looks for the method by name in the containing class, and then in its base classes. The method must be `static`, non-generic and accessible from the containing class. Its parameter and return types must match `T`, and when both types have nullable annotations, the annotations must also match. Methods in other classes aren't found, even with a qualified `nameof` expression, because `nameof` produces only the method name.

If no matching method is found, the analyzer reports error AVP2006, and the generator leaves the callback out of the registration. A name that isn't a valid C# identifier also causes AVP2006, and in that case the property isn't generated.

Passing the name with `nameof` keeps the attribute in sync when the method is renamed:

```csharp
[GeneratedStyledProperty(CoerceMethodName = nameof(CoerceRating))]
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
