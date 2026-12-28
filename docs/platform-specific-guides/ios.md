---
id: ios
title: iOS
description: How to set up, provision, and configure Avalonia apps for iOS, including rendering options, Mac Catalyst, and deep linking.
doc-type: how-to
---

import IOSOpenXcodeScreenshot from '/img/guides/platform-specific-guides/ios/ios-open-xcode.png';
import IOSCreateXcodeProjectScreenshot from '/img/guides/platform-specific-guides/ios/ios-create-xcode-project.png';
import IOSSelectProjectOptionsScreenshot from '/img/guides/platform-specific-guides/ios/ios-select-project-options.png';
import IOSSelectAnyDeviceScreenshot from '/img/guides/platform-specific-guides/ios/ios-select-any-device.png';
import IOSAddAdditionalSimulatorsScreenshot from '/img/guides/platform-specific-guides/ios/ios-add-additional-simulators.png';
import IOSProvisionPhoneScreenshot from '/img/guides/platform-specific-guides/ios/ios-provision-phone.png';
import IOSSelectDeviceScreenshot from '/img/guides/platform-specific-guides/ios/ios-select-device.png';
import IOSCertScreenshot from '/img/guides/platform-specific-guides/ios/ios-cert.png';

:::warning
**Known issue:** As of October 2026, the .NET 11 SDK RC2 only supports Xcode 26.0 when targeting .NET 10. If you update an iOS, tvOS or Mac Catalyst project to the .NET 11 SDK, but keep the target version as .NET 10, you will be required to downgrade your Xcode to 26.0. Downgrading Xcode, however, makes it incompatible with macOS 27 and causes [SkiaSharp not to copy native libaries](https://github.com/dotnet/SkiaSharp/issues/4031).

To ensure your app continues to work with the .NET 11 SDK, it is recommended you change your project's target version to .NET 11.
:::

## Setting up your developer environment

### Prerequisites

On a Mac you will need to have the latest version of macOS and Xcode installed.

### Install the SDK

First it is very important to install the correct [dotnet SDK](https://dotnet.microsoft.com/en-us/download/dotnet/6.0). At the time of writing, the lowest sdk version that works is 6.0.200.

### Install the workload

```bash
dotnet workload install ios
```

:::info
You may need to run the command with `sudo`\
\
You may also need to uninstall old versions. `dotnet workload remove ios`
:::

This will allow you to build applications for iOS on any platform. However you will only be able to test and run them if you have access to actual macOS hardware with Xcode installed.

## Provisioning a device with Xcode

To deploy to a physical iPhone or iPad, you must first provision your device using Xcode. This creates a signing certificate and associates your device with a development provisioning profile.

Before continuing, follow this [guide to create a free Apple developer signing certificate](https://docs.microsoft.com/en-us/xamarin/ios/get-started/installation/device-provisioning/free-provisioning).

You need to create an Xcode app project that has the same `bundle identifier` that you will use in your Avalonia application.

1. Open Xcode

<Image light={IOSOpenXcodeScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

2. Select Create a new Xcode project

<Image light={IOSCreateXcodeProjectScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

3. Select iOS and App and click Next.

<Image light={IOSSelectProjectOptionsScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

4. Type in a name for your project and Organisation. Keep all the rest of the information the same.

5. Choose a directory to save the project. You will not need to keep the project so don't worry too much about where.

6. In the status bar at the top click on the "Any device (arm64)"

<Image light={IOSSelectAnyDeviceScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

7. At the bottom of the list click "Add Additional Simulators..."

<Image light={IOSAddAdditionalSimulatorsScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

8. Click on devices and connect your iPhone or iPad with the USB cable. Xcode will start to provision your phone for development.

<Image light={IOSProvisionPhoneScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

9. Select your iPhone or iPad from the device list.

<Image light={IOSSelectDeviceScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

10. Click the play button and the app will be installed and run on your phone.

If successful, your device is now provisioned for development. To find your code signing key, open the **Keychain Access** application and search for "development".

<Image light={IOSCertScreenshot} alt="" position="center" maxWidth={400} cornerRadius="true"/>

The bold text at the top of the window on your selected development certificate is your signing key value (e.g., `Apple Development: dan@walms.co.uk (3L323F7VSS)`).

## Configuring iOS platform options

`iOSPlatformOptions` controls how Avalonia renders on iOS. Apply it by overriding `CustomizeAppBuilder` in your `AppDelegate`, which inherits from `AvaloniaAppDelegate`:

```csharp
protected override AppBuilder CustomizeAppBuilder(AppBuilder builder)
{
    return base.CustomizeAppBuilder(builder)
        .With(new iOSPlatformOptions
        {
            RenderingMode = new[]
            {
                iOSRenderingMode.Metal,
                iOSRenderingMode.OpenGl
            }
        });
}
```

### Rendering mode

`RenderingMode` is an ordered list of graphics backends. Avalonia tries each one in turn and uses the first that initializes successfully, so the first entry has the highest priority. The default is a two-item list of `Metal` first, `OpenGl` second.

| Mode | Description |
|---|---|
| `Metal` | GPU rendering through Metal. |
| `OpenGl` | GPU rendering through EAGL on iOS and tvOS. Not supported on Mac Catalyst. |

`RenderingMode` must contain at least one mode. If it is empty, or none of the listed modes initialize, Avalonia throws an `InvalidOperationException`.

## Mac Catalyst

Mac Catalyst allows you to run your Avalonia iOS app on macOS without writing a separate macOS project. This is useful when your app relies heavily on UIKit APIs or when you want to embed Avalonia inside a MAUI hybrid application (which uses Catalyst for desktop support on macOS).

:::note
For native macOS development, Avalonia's AppKit-based backend remains the recommended approach. It provides direct access to macOS windowing, Metal rendering, and native menus without the Catalyst translation layer. See the [macOS platform guide](/docs/platform-specific-guides/macos) for details.
:::

### Setting up Mac Catalyst

1. Install the Mac Catalyst workload:

```bash
dotnet workload install maccatalyst
```

2. Add `net10.0-maccatalyst` to the target frameworks in your iOS project:

```xml
<PropertyGroup>
    <TargetFrameworks>net10.0-ios;net10.0-maccatalyst</TargetFrameworks>
</PropertyGroup>
```

3. Build and run targeting Mac Catalyst:

```bash
dotnet build -f net10.0-maccatalyst
dotnet run -f net10.0-maccatalyst
```

The app runs as a native macOS application using Apple's Catalyst translation layer. It appears in the Dock, supports macOS window management, and can be distributed through the Mac App Store.

### When to use Mac Catalyst vs. the default macOS backend

For most Avalonia apps, the default macOS backend (Avalonia Native) is the better choice. It uses a lightweight native library (`libAvaloniaNative.dylib`) that provides windowing, input, rendering, menus, and accessibility without depending on the .NET macOS or Catalyst workloads. This means you can build, package, and sign your macOS app from Windows or Linux with no Mac required during development. See [How Avalonia runs on macOS](/docs/platform-specific-guides/macos#how-avalonia-runs-on-macos) for details.

Mac Catalyst is a narrower option for specific scenarios: apps that are deeply tied to UIKit APIs, or apps embedded within a MAUI hybrid project (which uses Catalyst for its macOS target). In those cases, Catalyst lets you reuse your iOS project directly rather than maintaining a separate macOS entry point.

| Consideration | Default macOS backend | Mac Catalyst |
|---|---|---|
| Build from Windows or Linux | Yes | No (requires macOS) |
| .NET workload required | None (`net10.0` is sufficient) | `maccatalyst` workload |
| Native API surface | Minimal (UI essentials only) | UIKit subset via Catalyst translation |
| Shares project with iOS | No (separate Desktop project) | Yes (same iOS project) |
| MAUI hybrid embedding | No | Yes |
| Recommended for new Avalonia apps | Yes | No |

## High refresh rate displays

Starting with Avalonia 12.2, the iOS backend asks for the display's refresh rate, up to 120 Hz on ProMotion devices. iOS can still lower the rate, for example in Low Power Mode.

On iPhone, iOS keeps your app at 60 Hz unless your `Info.plist` contains the `CADisableMinimumFrameDurationOnPhone` key:

```xml
<key>CADisableMinimumFrameDurationOnPhone</key>
<true/>
```

iPad does not need this key. If the key is missing on a ProMotion iPhone, Avalonia logs a warning at startup and rendering stays at 60 Hz.

If your app cannot sustain high frame rates, you can keep the system's default rate by turning off `EnableHighRefreshRate` in `iOSPlatformOptions`:

```csharp
[Register("AppDelegate")]
public partial class AppDelegate : AvaloniaAppDelegate<App>
{
    protected override AppBuilder CustomizeAppBuilder(AppBuilder builder)
    {
        return base.CustomizeAppBuilder(builder)
            .With(new iOSPlatformOptions { EnableHighRefreshRate = false });
    }
}
```

## Deep linking and universal links

iOS supports two mechanisms for opening your app from a URL:

### Custom URL schemes

Register a custom URL scheme (e.g., `myapp://`) by adding `CFBundleURLTypes` to your `Info.plist`:

```xml
<key>CFBundleURLTypes</key>
<array>
    <dict>
        <key>CFBundleURLName</key>
        <string>MyApp</string>
        <key>CFBundleURLSchemes</key>
        <array>
            <string>myapp</string>
        </array>
    </dict>
</array>
```

### Universal links

Universal links associate your app with a web domain, allowing standard `https://` URLs to open your app directly. To configure them:

1. Add the Associated Domains entitlement to your app. Create or update your `Entitlements.plist`:
   ```xml
   <key>com.apple.developer.associated-domains</key>
   <array>
       <string>applinks:example.com</string>
   </array>
   ```
2. Host an `apple-app-site-association` file on your web server at `https://example.com/.well-known/apple-app-site-association`.

### Handling activation

Both custom URL schemes and universal links raise the `Activated` event on `IActivatableLifetime` with `ActivationKind.OpenUri`:

```csharp
if (Application.Current.TryGetFeature<IActivatableLifetime>() is { } activatableLifetime)
{
    activatableLifetime.Activated += (s, a) =>
    {
        if (a is ProtocolActivatedEventArgs protocolArgs
            && protocolArgs.Kind == ActivationKind.OpenUri)
        {
            // Handle the URI
            var uri = protocolArgs.Uri;
        }
    };
}
```

This works with the scene-based lifecycle used in Avalonia 12. See [Activatable Lifetime](/docs/services/activatable-lifetime) for the full API reference.

## See also

- [Deploying on iOS](/docs/deployment/ios) (simulator, device, and publishing)
- [macOS platform guide](/docs/platform-specific-guides/macos) (native AppKit backend)
- [Activatable Lifetime](/docs/services/activatable-lifetime) for handling URI, file, and background activation