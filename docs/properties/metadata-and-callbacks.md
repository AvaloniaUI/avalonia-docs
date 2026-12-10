---
id: metadata-and-callbacks
title: Metadata and callbacks
description: Avalonia property metadata options, including default values, binding modes, coercion and validation, for source-generated and manually registered properties.
doc-type: reference
---

Every Avalonia property has metadata for optional configurations such as default value, binding behavior, validation and coercion logic, etc. You can specify metadata when registering a property, or override them for derived types.

[Source-generated properties](/docs/properties/source-generated-properties) use the attribute properties listed in the tables below. If you are registering a property manually, use the equivalent parameter from the corresponding registration method instead.

## Styled property metadata

Attribute properties are used with [`GeneratedStyledPropertyAttribute`](/api/avalonia/generatedstyledpropertyattribute). Method parameters are used with the [`Register` method](/api/avalonia/avaloniaproperty#register-method).

| Attribute property | Equivalent parameter | Type | Description |
|---|---|---|---|
| `DefaultValue` | `defaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. |
| `Inherits` | `inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. |
| `DefaultBindingMode` | `defaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `EnableDataValidation` | `enableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. |
| `ValidateMethodName` | `validate` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). |
| `CoerceMethodName` | `coerce` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). |
| `AddOwnerFrom` | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

## Direct property metadata

Attribute properties are used with [`GeneratedDirectPropertyAttribute`](/api/avalonia/generateddirectpropertyattribute). Method parameters are used with the [`RegisterDirect` method](/api/avalonia/avaloniaproperty#registerdirect-method).

| Attribute property | Equivalent parameter | Type | Description |
|---|---|---|---|
| `UnsetValue` | `unsetValue` | `object?` | The property's value after it is cleared, for example with `ClearValue`. Does not set the initial value, which is determined by the [property initializer](#initial-value). |
| `DefaultBindingMode` | `defaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `EnableDataValidation` | `enableDataValidation` | `bool` | Whether the property reports data validation errors. `false` by default. |
| `AddOwnerFrom` | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

## Attached property metadata

Attribute properties are used with [`GeneratedAttachedPropertyAttribute`](/api/avalonia/generatedattachedpropertyattribute). Method parameters are used with the [`RegisterAttached` method](/api/avalonia/avaloniaproperty#registerattached-overloads).

| Attribute property | Equivalent parameter | Type | Description |
|---|---|---|---|
| `DefaultValue` | `defaultValue` | `object?` | The property's default value. If unset, the default is the default value of `T`. |
| `Inherits` | `inherits` | `bool` | Whether descendant elements [inherit the property value](/docs/properties/property-value-inheritance). `false` by default. |
| `DefaultBindingMode` | `defaultBindingMode` | [`BindingMode`](/api/avalonia/data/bindingmode) | The property's default binding mode. If unset, the property uses `BindingMode.OneWay`. |
| `ValidateMethodName` | `validate` | `string?` | Name of a validation method. See [Callback methods](#callback-methods). |
| `CoerceMethodName` | `coerce` | `string?` | Name of a coercion method. See [Callback methods](#callback-methods). |
| `AddOwnerFrom` | [`AddOwner`](/api/avalonia/styledproperty-1#addowner-method) | `Type?` | Reuse an existing property from the specified base type instead of registering a new property. |

## Default values

Specify a default value when registering a [styled](/docs/properties/#styled-properties) or [attached](/docs/properties/#attached-properties) property.

<Tabs>

<TabItem value="generated" label="Source generator">

```csharp
[GeneratedStyledProperty(DefaultValue = 1.0)]
public partial double Opacity { get; set; }
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public static readonly StyledProperty<double> OpacityProperty =
    AvaloniaProperty.Register<MyControl, double>(nameof(Opacity), defaultValue: 1.0);
```

</TabItem>

</Tabs>

### Overriding default values

A derived control can change the default value of an inherited property:

```csharp
public class MySpecialButton : Button
{
    static MySpecialButton()
    {
        // Change the default Background for MySpecialButton
        BackgroundProperty.OverrideDefaultValue<MySpecialButton>(Brushes.LightBlue);
    }
}
```

You can also supply full metadata when overriding:

```csharp
static MySpecialButton()
{
    BackgroundProperty.OverrideMetadata<MySpecialButton>(
        new StyledPropertyMetadata<IBrush?>(new Optional<IBrush?>(Brushes.LightBlue)));
}
```

:::caution
Metadata overrides must be registered in the static constructor of the type. Overriding metadata after any instance of the type has been created results in undefined behavior.

You also can't override the metadata of the type that registered the property. Calling `OverrideDefaultValue` or `OverrideMetadata` for that type throws an `InvalidOperationException`, because its metadata is already set.
:::

## Coercion

A coercion callback adjusts the property value before it is stored. This is useful for enforcing constraints, such as clamping a number to a valid range.

The coercion callback receives the `AvaloniaObject` instance and the proposed value, and returns the adjusted value. Coercion runs every time the effective value changes, regardless of the value source.

Coercion is supported for [styled](/docs/properties/#styled-properties) and [attached](/docs/properties/#attached-properties) properties. Direct properties requiring coercion need [custom logic in the CLR setter](#coercion-and-validation-for-direct-properties).

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator">

Name the coercion method with `CoerceMethodName`, then put the coercion logic in the named method.

```csharp
[GeneratedStyledProperty(DefaultValue = 0.0, CoerceMethodName = nameof(CoerceProgress))]
public partial double Progress { get; set; }

private static double CoerceProgress(AvaloniaObject sender, double value)
{
    // Clamp between 0 and 100
    return Math.Clamp(value, 0.0, 100.0);
}
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public static readonly StyledProperty<double> ProgressProperty =
    AvaloniaProperty.Register<MyControl, double>(
        nameof(Progress),
        defaultValue: 0.0,
        coerce: CoerceProgress);

private static double CoerceProgress(AvaloniaObject sender, double value)
{
    // Clamp between 0 and 100
    return Math.Clamp(value, 0.0, 100.0);
}

public double Progress
{
    get => GetValue(ProgressProperty);
    set => SetValue(ProgressProperty, value);
}
```

</TabItem>

</Tabs>

### Triggering re-coercion

If your coercion logic depends on another property, you can trigger re-coercion when that other property changes using `OnPropertyChanged`.

```csharp
protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
{
    base.OnPropertyChanged(change);

    if (change.Property == MaximumProperty)
    {
        // Re-coerce Progress when Maximum changes
        CoerceValue(ProgressProperty);
    }
}
```

## Validation

A validation callback rejects values that are never valid for a property. Unlike coercion, validation does not adjust the value. It returns `true` to accept or `false` to reject. Invalid values throw an exception.

Validation is supported for [styled](/docs/properties/#styled-properties) and [attached](/docs/properties/#attached-properties) properties. Direct properties requiring validation need [custom logic in the CLR setter](#coercion-and-validation-for-direct-properties).

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator">

Name the validation method with `ValidateMethodName`, then put the validation logic in the named method.

```csharp
[GeneratedStyledProperty(DefaultValue = 1, ValidateMethodName = nameof(ValidateColumnSpan))]
public partial int ColumnSpan { get; set; }

private static bool ValidateColumnSpan(int value) => value > 0;
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public static readonly StyledProperty<int> ColumnSpanProperty =
    AvaloniaProperty.Register<MyControl, int>(
        nameof(ColumnSpan),
        defaultValue: 1,
        validate: v => v > 0);

public int ColumnSpan
{
    get => GetValue(ColumnSpanProperty);
    set => SetValue(ColumnSpanProperty, value);
}
```

</TabItem>

</Tabs>

:::info
Validation is set once at registration and cannot be overridden per type. Use coercion when you need per-type or instance-dependent value adjustment.
:::


## Coercion and validation for direct properties

[Direct properties](/docs/properties/#direct-properties) do not support coercion and validation through metadata. If you need these functions, implement them in the CLR property setter instead.

The [property source generator](/docs/properties/source-generated-properties) cannot customize a setter as shown here. You must manually register a property if it has setter checks.

```csharp
private int _retryCount;

public int RetryCount
{
    get => _retryCount;
    set
    {
        if (value < 0)
            throw new ArgumentOutOfRangeException(nameof(value));
        SetAndRaise(RetryCountProperty, ref _retryCount, value);
    }
}
```

## See also

- [Property system overview](/docs/properties): Overview of property types and registration.
- [Value precedence](/docs/properties/value-precedence): How the property system resolves values from multiple sources.
- [Property value inheritance](/docs/properties/property-value-inheritance): How values propagate down the tree.
- [Source-generated properties](/docs/properties/source-generated-properties): Reference for declaring properties with the property source generator.
