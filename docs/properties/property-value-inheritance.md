---
id: property-value-inheritance
title: Property value inheritance
description: How Avalonia properties propagate values from parent to descendant elements in the visual tree, including built-in inherited properties and creating custom ones.
doc-type: explanation
---

Property value inheritance allows a property value set on a parent element to propagate down to its descendants in the visual tree, without each descendant needing to set the value explicitly.

## How it works

When an Avalonia property is registered with `inherits: true`, and no local, styled, or animated value is set on the current element, the property system checks its ancestor elements in the visual tree. The first ancestor that has a value for the property provides the inherited value.

Inherited values have the lowest priority in the [value precedence](/docs/properties/value-precedence) system. Any value set locally, or provided by a style or animation, overrides an inherited value.

Some of Avalonia's built-in properties are inheritable by default, such as `FontSize`, `FontFamily`, `FlowDirection` and `RequestedThemeVariant`.

## Example

Setting `TextElement.FontSize` on a container control applies that value to all descendant text controls that do not set their own `FontSize`.

<XamlPreview>

```xml
<UserControl xmlns="https://github.com/avaloniaui">
  <StackPanel TextElement.FontSize="18"
              Margin="10" Spacing="10">
    <!-- Inherits FontSize="18" -->
    <TextBlock Text="Large text" />

    <!-- Overrides with its own FontSize -->
    <TextBlock Text="Small text" FontSize="12" />

    <!-- Also inherits FontSize="18" -->
    <Button Content="Large button text" />
  </StackPanel>
</UserControl>
```

</XamlPreview>

## Creating an inherited property

To create a custom property that inherits its value, set `Inherits = true` if using the [property source generator](/docs/properties/source-generated-properties), or set `inherits: true` if registering manually.

In the example below, any descendant of `MyControl` can read the `IsCompact` value. If the descendant is also a `MyControl`, it automatically receives the inherited value.

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator">

```csharp
public partial class MyControl : Control
{
    [GeneratedStyledProperty(DefaultValue = false, Inherits = true)]
    public partial bool IsCompact { get; set; }
}
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public class MyControl : Control
{
    public static readonly StyledProperty<bool> IsCompactProperty =
        AvaloniaProperty.Register<MyControl, bool>(
            nameof(IsCompact),
            defaultValue: false,
            inherits: true);

    public bool IsCompact
    {
        get => GetValue(IsCompactProperty);
        set => SetValue(IsCompactProperty, value);
    }
}
```

</TabItem>

</Tabs>

### Making the property available to descendants

For descendants of different types to read the inherited property, they need to register ownership using the [`AddOwner` method](/api/avalonia/styledproperty-1#addowner-method).

<Tabs groupId="property-registration">

<TabItem value="generated" label="Source generator">

```csharp
public partial class MyChildControl : Control
{
    [GeneratedStyledProperty(AddOwnerFrom = typeof(MyControl))]
    public partial bool IsCompact { get; set; }
}
```

</TabItem>

<TabItem value="manual" label="Manual registration">

```csharp
public class MyChildControl : Control
{
    public static readonly StyledProperty<bool> IsCompactProperty =
        MyControl.IsCompactProperty.AddOwner<MyChildControl>();

    public bool IsCompact
    {
        get => GetValue(IsCompactProperty);
        set => SetValue(IsCompactProperty, value);
    }
}
```

</TabItem>

</Tabs>

## Inheritance of `DataContext`

[Data context](/docs/data-binding/data-context) itself is an inherited property. When you set a `DataContext` on a `Window`, all controls in the window inherit the same data context.

Read more about data context in the [Data binding](/docs/data-binding/introduction-to-data-binding) section of this site.

```csharp title="Code-behind"
public partial class MyWindow : Window
{
    public MyWindow()
    {
        InitializeComponent();
        DataContext = new MyViewModel();
    }
}
```

```xml title="XAML"
<!-- All controls in the window inherit the DataContext -->
<Window>
    <StackPanel>
        <!-- Binds to MyViewModel.Name -->
        <TextBlock Text="{Binding Name}" />

        <!-- Binds to MyViewModel.Email -->
        <TextBox Text="{Binding Email}" />
    </StackPanel>
</Window>
```

## See also

- [Property system overview](/docs/properties): Overview of the Avalonia property system and property types.
- [Value precedence](/docs/properties/value-precedence): How inherited values fit into the priority order.
- [Source-generated properties](/docs/properties/source-generated-properties): Reference for the property source generator.
- [Data context](/docs/data-binding/data-context): How the `DataContext` inherited property works with data binding.
