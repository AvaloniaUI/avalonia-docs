---
id: defining-properties
title: Defining properties for custom controls
sidebar_label: Defining properties
description: Define styled, direct or attached properties on custom Avalonia controls, using the property source generator or manual registration.
doc-type: how-to
---

import DefiningPropertyPreviewScreenshot from '/img/custom-controls/defining-property-preview.png';
import DataValidationCustomControl from '/img/custom-controls/data-validation-custom-control.png';

When creating a custom control, you can give it the following types of properties. This page walks you through registering and using each type, so you can choose the right ones for your control.

1. [Styled property](#styled-properties): Set by the Avalonia styling system.
2. [Direct property](#direct-properties): Has a backing C# field, supports data binding.
3. [Attached property](#attached-properties): Hosted in a separate container class, then configured in XAML.

You can define each type in one of two ways:

- With the Avalonia property source generator, available since Avalonia 12.2. You declare a `partial` property or method and mark it with an attribute, and the generator writes the registration for you.
- By registering the property manually, which works in every Avalonia version.

The examples on this page show both. To choose between them, see [Generated or manual registration](#generated-or-manual-registration).

## Generated or manual registration

_Available since Avalonia 12.2_

A manually registered property needs two members: a static field that registers the property with the Avalonia property system, and a CLR property whose accessors read and write the value through that field. With the source generator, you write only the CLR property, as a `partial` property marked with an attribute. The generator writes the static field and the accessor bodies when you build the project.

```csharp
public partial class MyControl : Control
{
    [GeneratedStyledProperty]
    public partial double CornerRadius { get; set; }
}
```

There is one attribute for each type of property:

| Attribute | Apply it to | The generator adds |
|---|---|---|
| [`GeneratedStyledProperty`](/api/avalonia/generatedstyledpropertyattribute) | A `partial` instance property | A `StyledProperty<T>` field, and accessors that call `GetValue` and `SetValue` |
| [`GeneratedDirectProperty`](/api/avalonia/generateddirectpropertyattribute) | A `partial` instance property | A `DirectProperty<TOwner, T>` field, a backing field, and accessors that call `SetAndRaise` |
| [`GeneratedAttachedProperty`](/api/avalonia/generatedattachedpropertyattribute) | A `static partial` method named `Get[PropertyName]` | An `AttachedProperty<T>` field, the body of the `Get` method, and a matching `Set` method |

The generator is included in the `Avalonia` package and is turned on by default. It needs Avalonia 12.2 or later and C# 13 or later, and the `partial` modifier on the class as well as on the property or method. Projects that target .NET 8 use C# 12 by default, so set `LangVersion` in the project file. For the full requirements, every attribute option, the generated code, the build diagnostics, and how to turn the generator off, see [Source-generated properties](/docs/properties/source-generated-properties).

### When to register manually

Manual registration is still fully supported, and you can use both approaches in the same class. Register a property manually when:

- Your code must also build against Avalonia versions earlier than 12.2.
- The default value is not a compile-time constant, such as a brush or a `Thickness`. Attribute arguments must be constants.
- A direct property's setter needs extra logic, such as checking the value before storing it. The generator writes the accessors, so you can't add code to them.
- The validation or coercion logic is a lambda, or is defined in a class that your control doesn't derive from. The generator only accepts the name of a static method on your class or one of its base classes.

## Styled properties

A styled property stores its value inside the Avalonia property system, not a backing field. As a result, styled properties can participate in styling, animations and value precedence. Use a styled property when you want to allow users to style or animate the property.

:::info
For more information on using styles in Avalonia, see the [Styles](/docs/styling/styles) guide.
:::

### Naming conventions

The static field must follow the pattern `[PropertyName]Property`, e.g., `BackgroundProperty`, `FontWeightProperty`. Avalonia uses this convention to map XAML attributes to properties automatically.

Failure to follow this naming convention may result in "Unable to find suitable setter or adder for property" errors during compilation.

```csharp title="C#"
public static readonly StyledProperty<double> CornerRadiusProperty = ...
```

```xml title="XAML"
<local:MyControl CornerRadius="8" />
```

With the source generator, you don't write the field. The generator names it after the property, so don't end the property name with `Property`. For example, a property named `CountProperty` produces a field named `CountPropertyProperty`, and the build reports warning AVP2100.

### Registering a styled property

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

To declare a styled property with the source generator:

1. Add the `partial` modifier to your control class.
2. Add a `partial` property with `get` and `set` accessors.
3. Mark the property with `[GeneratedStyledProperty]`, and set any of the options listed after this example.

The following example declares a `CornerRadius` styled property with a default value of `0.0`:

```csharp
public partial class MyControl : Control
{
    /// <summary>
    /// Gets or sets the radius of the control's corners.
    /// </summary>
    [GeneratedStyledProperty(DefaultValue = 0.0)]
    public partial double CornerRadius { get; set; }
}
```

The generator adds a `CornerRadiusProperty` field with the same accessibility as the property, so you can refer to `CornerRadiusProperty` in your own code. Write XML documentation comments on the partial property, as in the example.

</TabItem>

<TabItem value="manual" label="Manual registration">

To register a styled property:

1. Add a `static readonly` field of type `StyledProperty<T>`.
2. Use the method `AvaloniaProperty.Register` to register.
3. Provide a CLR getter and setter that call `GetValue` and `SetValue` respectively.

The following example registers a `CornerRadius` styled property with a default value of `0.0`:

```csharp
public class MyControl : Control
{
    public static readonly StyledProperty<double> CornerRadiusProperty =
        AvaloniaProperty.Register<MyControl, double>(nameof(CornerRadius), defaultValue: 0.0);

    public double CornerRadius
    {
        get => GetValue(CornerRadiusProperty);
        set => SetValue(CornerRadiusProperty, value);
    }
}
```

:::warning
The CLR property getter/setter must **only** call `GetValue` and `SetValue`. Avoid adding other methods, because some property changes do not use the CLR property.
:::

</TabItem>

</Tabs>

The following options configure a styled property. `Register` accepts them as optional parameters, and `GeneratedStyledProperty` accepts them as attribute properties:

| `Register` parameter | Attribute property | Description |
|---|---|---|
| `name` | None | The property name. Must match the CLR property name. The generator uses the property name automatically. |
| `defaultValue` | `DefaultValue` | The default value of the property. The attribute property only accepts constants. |
| `inherits` | `Inherits` | Whether the value inherits down the visual tree. |
| `defaultBindingMode` | `DefaultBindingMode` | The default binding mode (`OneWay`, `TwoWay`, `OneTime`, or `OneWayToSource`). |
| `validate` | `ValidateMethodName` | A function that returns `false` for values that should be rejected. The attribute property takes the name of a method with the signature `static bool Method(T value)`. |
| `coerce` | `CoerceMethodName` | A function that adjusts the value before it is applied. The attribute property takes the name of a method with the signature `static T Method(AvaloniaObject sender, T value)`. |
| `enableDataValidation` | `EnableDataValidation` | Whether the property reports data validation errors. See [Data validation support](#data-validation-support). |

With the source generator, pass method names with `nameof`, so that renaming a method also updates the attribute. The method can be on your class or one of its base classes. If the name doesn't match a static method with the expected signature, the build reports error AVP2006.

The following example declares a `Rating` property that rejects negative values and limits values to a maximum of 5:

```csharp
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

### Reusing an existing styled property

If another control already defines a property you wish to use (e.g., `Background` on `Border`), you can use `AddOwner` instead of registering a new property. By doing so, the properties share a single property identity, meaning styles targeting the property work on all controls that share it.

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

Set `AddOwnerFrom` to the type that defines the property. The generator calls `AddOwner` on that type's `[PropertyName]Property` field instead of registering a new property.

```csharp
public partial class MyCustomControl : Control
{
    [GeneratedStyledProperty(AddOwnerFrom = typeof(Border))]
    public partial IBrush? Background { get; set; }
}
```

You can combine `AddOwnerFrom` with `DefaultValue`, `DefaultBindingMode`, `CoerceMethodName` and `EnableDataValidation` to change the property's metadata for your control. You can't combine it with `Inherits` or `ValidateMethodName`, because those settings belong to the original registration.

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public class MyCustomControl : Control
{
    public static readonly StyledProperty<IBrush?> BackgroundProperty =
        Border.BackgroundProperty.AddOwner<MyCustomControl>();

    public IBrush? Background
    {
        get => GetValue(BackgroundProperty);
        set => SetValue(BackgroundProperty, value);
    }
}
```

</TabItem>

</Tabs>

### Styling a custom property

Once a styled property is registered, users can target it in XAML to set its style. The following example sets the `Background` of a custom control through a style:

<Tabs>

<TabItem value="xaml" label="MainWindow.axaml">

```xml
<Window xmlns="https://github.com/avaloniaui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:d="http://schemas.microsoft.com/expression/blend/2008"
        xmlns:cc="using:AvaloniaCCExample.CustomControls"
        xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
        mc:Ignorable="d" d:DesignWidth="800" d:DesignHeight="450"
        x:Class="AvaloniaCCExample.MainWindow"
        Title="Avalonia Custom Control">

  <Window.Styles>
    <Style Selector="cc|MyCustomControl">
      <Setter Property="Background" Value="Yellow"/>
    </Style>
  </Window.Styles>

  <cc:MyCustomControl Height="200" Width="300"/>

</Window>
```

</TabItem>

<TabItem value="csharp" label="MyCustomControl.cs">

```csharp
using Avalonia;
using Avalonia.Controls;
using Avalonia.Media;

namespace AvaloniaCCExample.CustomControls
{
    public class MyCustomControl : Control
    {
        public static readonly StyledProperty<IBrush?> BackgroundProperty =
            Border.BackgroundProperty.AddOwner<MyCustomControl>();

        public IBrush? Background
        {
            get { return GetValue(BackgroundProperty); }
            set { SetValue(BackgroundProperty, value); }
        }

        public sealed override void Render(DrawingContext context)
        {
            if (Background != null)
            {
                var renderSize = Bounds.Size;
                context.FillRectangle(Background, new Rect(renderSize));
            }
            base.Render(context);
        }
    }
}
```

</TabItem>

</Tabs>

<Image light={DefiningPropertyPreviewScreenshot} alt="Preview of a custom control with a defined property" position="center" maxWidth={400} cornerRadius="true"/>

## Direct properties

A direct property is backed by a conventional C# field. It does not participate in styling or animation, but supports data binding and change notifications. Use a direct property when:

- You need a **read-only** property. (Styled properties cannot be read-only.)
- You want **better performance**. (Values of direct properties are read directly from the field.)
- You want a property that **cannot be styled**.

### Registering a direct property

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

Mark a `partial` property with `[GeneratedDirectProperty]`. The generator adds the `StatusProperty` registration, a backing field, and a setter that calls `SetAndRaise`:

```csharp
public partial class MyControl : Control
{
    [GeneratedDirectProperty]
    public partial string? Status { get; set; }
}
```

To give the property an initial value, add a property initializer, for example `public partial string? Status { get; set; } = "Ready";`. Property initializers on generated direct properties require C# 14.

For the other options, such as `UnsetValue` and `EnableDataValidation`, see [`GeneratedDirectPropertyAttribute`](/api/avalonia/generateddirectpropertyattribute).

</TabItem>

<TabItem value="manual" label="Manual registration">

Use `AvaloniaProperty.RegisterDirect`. Provide getter and setter delegates that point to your backing field:

```csharp
public class MyControl : Control
{
    public static readonly DirectProperty<MyControl, string?> StatusProperty =
        AvaloniaProperty.RegisterDirect<MyControl, string?>(
            nameof(Status),
            o => o.Status,
            (o, v) => o.Status = v);

    private string? _status;

    public string? Status
    {
        get => _status;
        set => SetAndRaise(StatusProperty, ref _status, value);
    }
}
```

:::warning
Always use `SetAndRaise` in the CLR setter instead of assigning the backing field directly. `SetAndRaise` updates the field and raises the property-changed notification in a single call. Calling `SetValue` on a direct property will throw an exception.
:::

</TabItem>

</Tabs>

### Read-only direct properties

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

Make the setter `private`. The generator then registers the property without a setter delegate, so the property system treats it as read-only:

```csharp
public partial class MyControl : Control
{
    [GeneratedDirectProperty]
    public partial bool IsActive { get; private set; }
}
```

</TabItem>

<TabItem value="manual" label="Manual registration">

To create a read-only property, omit the setter delegate from the registration call and keep the CLR setter `private`:

```csharp
public class MyControl : Control
{
    public static readonly DirectProperty<MyControl, bool> IsActiveProperty =
        AvaloniaProperty.RegisterDirect<MyControl, bool>(
            nameof(IsActive),
            o => o.IsActive);

    private bool _isActive;

    public bool IsActive
    {
        get => _isActive;
        private set => SetAndRaise(IsActiveProperty, ref _isActive, value);
    }
}
```

</TabItem>

</Tabs>

:::caution
A non-public setter doesn't make a *styled* property read-only. Code, styles and bindings can still set the value through the property system. If you mark a styled property that has a non-public setter with `[GeneratedStyledProperty]`, the build reports warning AVP2101. Use a direct property instead.
:::

## Styled vs. direct properties

| Behavior | Styled property | Direct property |
|---|---|---|
| Participates in styling | Yes | No |
| Participates in animations | Yes | No |
| Supports value precedence | Yes | No (single value) |
| Can inherit values | Yes | No |
| Supports coercion | Yes | No |
| Performance | Property store lookup | Direct field access |
| Can be read-only | No | Yes |

## Responding to property changes

For styled and direct properties, you can react to property value changes by overriding `OnPropertyChanged` in your control.

This example demonstrates reacting to a background change by [invalidating the visual](/docs/custom-controls/custom-drawn-controls#manual-invalidation) and thereby updating to the new background.

```csharp
protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
{
    base.OnPropertyChanged(change);

    if (change.Property == BackgroundProperty)
    {
        // Invalidate the visual so the control repaints with the new background.
        InvalidateVisual();
    }
}
```

Generated properties work the same way. The source generator attributes don't have a change callback, so use `OnPropertyChanged`, or a class handler as shown in the [attached property example](#registering-an-attached-property).

## Data validation support

Data validation lets your control display an error when a bound property is detected as invalid.

Starting from [Avalonia v12](/docs/avalonia12-breaking-changes), properties registered with `enableDataValidation: true`, or generated with `EnableDataValidation = true`, report validation errors automatically. (i.e., You no longer need the `UpdateDataValidation` override calling `DataValidationErrors.SetError` from earlier versions of Avalonia.)

To add data validation to a custom control:

1. Register the property with `enableDataValidation: true`, or set `EnableDataValidation = true` on the source generator attribute.
2. Wrap the custom control in a [`DataValidationErrors`](/api/avalonia/controls/datavalidationerrors) control, so that errors can be displayed to users.
3. Optionally, style the `:error` pseudoclass to change the control's appearance when data is invalid.

For more information on data validation in Avalonia in general, see [Validation in data binding](/docs/data-binding/binding-validation).

### Enabling data validation on a property

`enableDataValidation` works with both [styled properties](#styled-properties) and [direct properties](#direct-properties). It is set the same way whether you are registering a new property with `Register` or reusing an existing property with `AddOwner`. With the source generator, set `EnableDataValidation = true` on `[GeneratedStyledProperty]` or `[GeneratedDirectProperty]`.

:::warning
You must set `BindingMode.TwoWay` on the property. Data validation works by returning the value to the binding source.
:::

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

```csharp
[GeneratedStyledProperty(
    DefaultValue = 1,
    // highlight-next-line
    DefaultBindingMode = BindingMode.TwoWay,
    EnableDataValidation = true)]
public partial int Value { get; set; }
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public static readonly StyledProperty<int> ValueProperty =
    AvaloniaProperty.Register<QuantityStepper, int>(nameof(Value),
        defaultValue: 1,
        // highlight-next-line
        defaultBindingMode: BindingMode.TwoWay,
        enableDataValidation: true);
```

</TabItem>

</Tabs>

### Displaying errors with `DataValidationErrors`

To display data validation errors to the user, enclose your custom control in a [`DataValidationErrors`](/api/avalonia/controls/datavalidationerrors) control. `DataValidationErrors` is a `ContentControl` that provides attached properties to handle error states.

Use `DataValidationErrors` within `<UserControl>` for [user controls](/controls/primitives/usercontrol), or within `<ControlTemplate>` for [templated controls](/docs/custom-controls/templated-controls).

```xml
<ControlTemplate> / <UserControl>
  <DataValidationErrors>
    <!-- your control's visuals -->
  </DataValidationErrors>
</ControlTemplate> / </UserControl>
```

While a control has errors, `DataValidationErrors` sets the `:error` pseudoclass. Target the pseudoclass with a `Style` to customize how the control should look when in an error state.

<Tabs>

<TabItem value="usercontrol" label="User control example">

```xml
<UserControl.Styles>
    <Style Selector="local|MyCustomControl:error Border#Frame">
        <Setter Property="BorderBrush" Value="Red" />
    </Style>
</UserControl.Styles>
```

</TabItem>

<TabItem value="templatedcontrol" label="Templated control example">

```xml
<ControlTheme>
    <Style Selector="^:error /template/ Border#PART_Border">
        <Setter Property="BorderBrush" Value="Red" />
    </Style>
</ControlTheme>
```

</TabItem>

</Tabs>

### Data validation example

The following example creates `QuantitySelector`, a control that sets a numeric value using **+** and **-** buttons. Data validation is enabled on `Value`, a styled property representing the number on the selector. It is bound to a view model that rejects quantities outside the range of 1 to 10. If an invalid value is set, the error state triggers, which turns the border red and displays an error message.

<Image light={DataValidationCustomControl} maxWidth={250} cornerRadius="true" position="center" alt="A numeric selector showing the number 11. The selector is highlighted in yellow and a text error message is shown underneath." />
<br />

<Tabs>

<TabItem value="custom-control-xaml" label="QuantitySelector.axaml">

```xml
<UserControl xmlns="https://github.com/avaloniaui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:local="using:ValidationDemo"
             x:Class="ValidationDemo.QuantitySelector"
             x:Name="root">

    <UserControl.Styles>
        <!-- Set the default color in Styles, not in the control itself.
             Colors set directly in the control override the :error style. -->
        <Style Selector="Border#Frame">
            <Setter Property="BorderBrush" Value="Gray" />
        </Style>
        <!-- Set the :error pseudoclass on the QuantitySelector. -->
        <Style Selector="local|QuantitySelector:error Border#Frame">
            <Setter Property="BorderBrush" Value="Red" />
        </Style>
    </UserControl.Styles>

    <DataValidationErrors Owner="{Binding #root}">
       <!-- Custom control layout goes inside DataValidationErrors. -->
       <Border x:Name="Frame" BorderThickness="1"
                CornerRadius="4" Padding="4">
           <StackPanel Orientation="Horizontal" Spacing="8">
                <Button Content="-" Click="DecreaseButtonClick" Width="32"/>
                <TextBlock Text="{Binding #root.Value}"
                           MinWidth="24" TextAlignment="Center"
                           VerticalAlignment="Center"/>
               <Button Content="+" Click="IncreaseButtonClick" Width="32"/>
            </StackPanel>
       </Border>
    </DataValidationErrors>

</UserControl>
```

</TabItem>

<TabItem value="custom-control-code-behind" label="QuantitySelector.axaml.cs">

```csharp
using Avalonia;
using Avalonia.Controls;
using Avalonia.Data;
using Avalonia.Interactivity;

namespace ValidationDemo;

public partial class QuantitySelector : UserControl
{
    public QuantitySelector()
    {
        InitializeComponent();
    }
    
    // Register Value as a new styled property.

    public static readonly StyledProperty<int> ValueProperty =
        AvaloniaProperty.Register<QuantitySelector, int>(
            nameof(Value),
            defaultValue: 1,
            defaultBindingMode: BindingMode.TwoWay,
            enableDataValidation: true);

    // Provide a getter and setter for Value.
    public int Value
    {
        get => GetValue(ValueProperty);
        set => SetValue(ValueProperty, value);
    }
    
    // Create events for the buttons to decrease or increase Value.
    private void DecreaseButtonClick(object? sender, RoutedEventArgs e)
    {
        Value--;
    }

    private void IncreaseButtonClick(object? sender, RoutedEventArgs e)
    {
        Value++;
    }
}
```

</TabItem>

<TabItem value="view-model" label="MainWindowViewModel.cs">

```csharp
using System;
using System.Collections;
using System.ComponentModel;

namespace ValidationDemo.ViewModels;

// View model implements INotifyPropertyChanged and INotifyDataErrorInfo to process data validation.
public partial class MainWindowViewModel : ViewModelBase, INotifyPropertyChanged, INotifyDataErrorInfo
{
    private int _quantity = 1;

    // Tell the binding to read the property for errors. 
    public int Quantity
    {
        get => _quantity;
        set
        {
            if (_quantity == value)
                return;

            _quantity = value;
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(nameof(Quantity)));

            ErrorsChanged?.Invoke(this, new DataErrorsChangedEventArgs(nameof(Quantity)));
        }
    }

    // Define error conditions and the error message to display.
    public bool HasErrors => _quantity is < 1 or > 10;

    public IEnumerable GetErrors(string? propertyName)
    {
        if (propertyName == nameof(Quantity) && HasErrors)
            return new[] { "Quantity must be between 1 and 10." };

        return Array.Empty<string>();
    }

    public event PropertyChangedEventHandler? PropertyChanged;
    public event EventHandler<DataErrorsChangedEventArgs>? ErrorsChanged;
}
```

</TabItem>

<TabItem value="main-window" label="MainWindow.axaml">

```xml
<!-- Ensure DataType is coming from the view model where Quantity is defined. -->
<Window xmlns="https://github.com/avaloniaui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:vm="using:ValidationDemo.ViewModels"
        xmlns:local="using:ValidationDemo"
        x:Class="ValidationDemo.Views.MainWindow"
        x:DataType="vm:MainWindowViewModel"
        Title="ValidationDemo">

    <!-- Put the custom control in the main window and bind Value to Quantity. -->
    <StackPanel Margin="20" Spacing="8">
        <TextBlock Text="Quantity (1-10 only):"/>
        <local:QuantitySelector Value="{Binding Quantity}" />
    </StackPanel>

</Window>

```

</TabItem>

</Tabs>

## Attached properties

An attached property lives in its own container class and is configured on compatible controls in XAML. This allows you to have additional properties that are not part of your custom control's own control class. For example, you may wish to use an attached property to allow child elements to specify their own layout positions within the parent custom control. (See [Custom Panel](/docs/custom-controls/custom-panel#adding-an-attached-property) for a practical example.)

### Naming conventions

- Like styled properties, the static field for the attached property follows the pattern `[PropertyName]Property`.
- The name parameter is `[PropertyName]` alone (without the `Property` suffix).
- With the source generator, you declare a `Get[PropertyName]` method, and the generator takes the property name from it. For example, `GetIsDimmed` declares a property named `IsDimmed`, with an `IsDimmedProperty` field and a `SetIsDimmed` method.

### Registering an attached property

The following examples create an attached property called `IsDimmed` in a standalone file `DimExtensions.cs`. It is a Boolean property that renders a control at 50% opacity when `True`.

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator (12.2+)">

To declare an attached property with the source generator:

1. Add a `partial` container class. The class doesn't need to inherit from `AvaloniaObject`, and it can be `static`.
2. Declare a `public static partial` method named `Get[PropertyName]`. Its parameter is the object that the property is set on, and its return type is the value type of the property.
3. Mark the method with `[GeneratedAttachedProperty]`.
4. Further define the behavior of the property, as necessary.

```csharp title="DimExtensions.cs"
using Avalonia;
using Avalonia.Controls;

namespace MyApp;

public static partial class DimExtensions
{
    // The parameter type sets which objects the property can be set on.
    // The generator adds IsDimmedProperty, the method body and SetIsDimmed.
    [GeneratedAttachedProperty]
    public static partial bool GetIsDimmed(Control element);

    // React when the value changes.
    static DimExtensions()
    {
        IsDimmedProperty.Changed.AddClassHandler<Control>((control, _) =>
            control.Opacity = GetIsDimmed(control) ? 0.5 : 1.0);
    }
}
```

</TabItem>

<TabItem value="manual" label="Manual registration">

1. Add a new container class inheriting from `AvaloniaObject`.
2. Use the `AvaloniaProperty.RegisterAttached` method to register the attached property.
3. Provide a CLR getter and setter that call `GetValue` and `SetValue` respectively.
4. Further define the behavior of the property, as necessary.

```csharp title="DimExtensions.cs"
using Avalonia;
using Avalonia.Controls;

namespace MyApp;

// Attached properties live in a container class that inherits from AvaloniaObject.
public class DimExtensions : AvaloniaObject
{
    // Register the attached property. The type arguments are:
    //    <owner class, type it can be set on, value type>.
    public static readonly AttachedProperty<bool> IsDimmedProperty =
        AvaloniaProperty.RegisterAttached<DimExtensions, Control, bool>("IsDimmed");

    // Provide static getter and setter. The XAML system finds these by name.
    public static void SetIsDimmed(Control element, bool value) =>
        element.SetValue(IsDimmedProperty, value);

    public static bool GetIsDimmed(Control element) =>
        element.GetValue(IsDimmedProperty);

    // React when the value changes.
    static DimExtensions()
    {
        IsDimmedProperty.Changed.AddClassHandler<Control>((control, _) =>
            control.Opacity = GetIsDimmed(control) ? 0.5 : 1.0);
    }
}
```

</TabItem>

</Tabs>

### Using the attached property in XAML

Declare the namespace in XAML. Then, set the attached property using dot notation.

The following example shows the `IsDimmed` attached property from the previous section applied to two buttons. The second button renders at half opacity because it is given `IsDimmed=True`.

```xml title="MainWindow.axaml"
<StackPanel>
    <Button Content="Normal" />
    <Button Content="Dimmed" local:DimExtensions.IsDimmed="True" />
</StackPanel>
```

## Common pitfalls

- **Mismatched names.** The `name` argument you pass to `Register` must match the CLR property name exactly. A mismatch causes errors at run-time. Generated properties take the name from the property, so they avoid this problem.
- **Leaving out `partial`.** Generated properties need the `partial` modifier on the class and on the property or method. Without it on the class, the build fails with error CS0751.
- **Adding code to the accessors of a generated property.** The generator writes the accessors, so a generated property can't have accessor bodies. If you add them, the build fails with error CS9249. Register the property manually instead.
- **Error CS9248 on a generated property.** The error "Partial property must have an implementation part" means the generator didn't generate that property. For an attached property, the equivalent error is CS8795. Check that the declaration meets the [requirements](/docs/properties/source-generated-properties#requirements), and that the attribute arguments are valid. For example, `AddOwnerFrom` can't be combined with `Inherits`. For the diagnostic that explains each cause, see [Diagnostics](/docs/properties/source-generated-properties#diagnostics).
- **Using `SetValue` with a direct property.** Direct properties require `SetAndRaise`. Calling `SetValue` throws an `InvalidOperationException`.
- **Adding a backing field for a styled property.** Styled properties store values inside the Avalonia property system. If you read from a local field, you will get stale data. Always use `GetValue` and `SetValue`.
- **Forgetting to call `base.OnPropertyChanged`.** If you override `OnPropertyChanged`, always call the base implementation first so the framework can process the change.

## See also

- [Avalonia property system](/docs/properties): Full reference for styled, direct, and attached properties.
- [Property value precedence](/docs/properties/value-precedence): How Avalonia resolves competing property values.
- [Metadata and callbacks](/docs/properties/metadata-and-callbacks): Default values, coercion, and validation.
- [Source-generated properties](/docs/properties/source-generated-properties): Reference for the source generator attributes, generated code and diagnostics.
- [`GeneratedStyledPropertyAttribute`](/api/avalonia/generatedstyledpropertyattribute), [`GeneratedDirectPropertyAttribute`](/api/avalonia/generateddirectpropertyattribute) and [`GeneratedAttachedPropertyAttribute`](/api/avalonia/generatedattachedpropertyattribute): API reference for the source generator attributes.
- [Validation in data binding](/docs/data-binding/binding-validation): Validation approaches available to a view model, and customizing how errors are displayed.
- [Defining events](/docs/custom-controls/defining-events): Add routed events to your custom controls.
- [Creating custom controls](/docs/custom-controls): Overview of the custom control types you can add properties to.
