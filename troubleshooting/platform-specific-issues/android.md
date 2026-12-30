---
id: android
title: Android issues
sidebar_label: Android
description: Troubleshoot Android-specific Avalonia build issues, including JAVA0000 errors caused by duplicate AndroidX classes.
doc-type: troubleshooting
---

## Build errors

#### Build fails with JAVA0000 "Type … is defined multiple times"

The Android project fails to build with errors similar to the following:

```text
error JAVA0000: Type androidx.core.animation.AnimatorKt$addListener$2 is defined multiple times: obj/Debug/net10.0-android/lp/73/jl/classes.jar:androidx/core/animation/AnimatorKt$addListener$2.class, obj/Debug/net10.0-android/lp/79/jl/classes.jar:androidx/core/animation/AnimatorKt$addListener$2.class
error JAVA0000: Directory 'obj/Debug/net10.0-android/lp/73' is from 'androidx.core.core.aar'.
error JAVA0000: Directory 'obj/Debug/net10.0-android/lp/79' is from 'androidx.core.core-ktx.aar'.
```

The last two lines show that the duplicate classes come from two different AndroidX packages: `Xamarin.AndroidX.Core` (`androidx.core.core.aar`) and `Xamarin.AndroidX.Core.Core.Ktx` (`androidx.core.core-ktx.aar`).

This happens when `Xamarin.AndroidX.Core` resolves to a newer version than `Xamarin.AndroidX.Core.Core.Ktx` and both libraries contain the same classes. For example, the Avalonia cross-platform template references `Xamarin.AndroidX.Core.SplashScreen` 1.2.0.2. If you update it to 1.2.0.3, NuGet resolves `Xamarin.AndroidX.Core` 1.19.0.1, while `Xamarin.AndroidX.Core.Core.Ktx` stays at 1.17.0.2. Version 1.19.0.1 of `androidx.core.core.aar` contains Kotlin extension classes, such as `androidx.core.animation.AnimatorKt`, that version 1.17.0.2 of `androidx.core.core-ktx.aar` also contains. The D8 compiler then finds two copies of each class.

To fix the error, add a direct reference to `Xamarin.AndroidX.Core.Core.Ktx` in your Android project, using the same version as the resolved `Xamarin.AndroidX.Core` package.

1. Find the resolved versions. From the solution folder, run the following command, replacing `MyApp.Android` with the folder of your Android project:

    ```bash
    dotnet list MyApp.Android package --include-transitive
    ```

    In the output, compare the versions of `Xamarin.AndroidX.Core` and `Xamarin.AndroidX.Core.Core.Ktx`.

2. Add the package reference. If your solution uses central package management (the template default), add the version to `Directory.Packages.props`:

    ```xml
    <ItemGroup>
        <PackageVersion Include="Xamarin.AndroidX.Core.Core.Ktx" Version="1.19.0.1" />
    </ItemGroup>
    ```

    Then add the reference to your Android project file:

    ```xml
    <ItemGroup>
        <PackageReference Include="Xamarin.AndroidX.Core.Core.Ktx" />
    </ItemGroup>
    ```

    If your solution does not use central package management, add the version directly in the Android project file:

    ```xml
    <ItemGroup>
        <PackageReference Include="Xamarin.AndroidX.Core.Core.Ktx" Version="1.19.0.1" />
    </ItemGroup>
    ```

    Replace `1.19.0.1` with the `Xamarin.AndroidX.Core` version from step 1.

3. Rebuild the Android project.

Alternatively, if you do not need the newer package that caused the conflict, revert it to its previous version. In the example above, reverting `Xamarin.AndroidX.Core.SplashScreen` to 1.2.0.2 also resolves the error.

## See also

- [Developing with Avalonia for Android](/docs/platform-specific-guides/android) for setting up the Android development environment
- [macOS issues](/troubleshooting/platform-specific-issues/macos), [WebAssembly issues](/troubleshooting/platform-specific-issues/webassembly), and [Windows issues](/troubleshooting/platform-specific-issues/windows) for other platform-specific troubleshooting
