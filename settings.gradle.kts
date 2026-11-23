rootProject.name = "GameBox"

enableFeaturePreview("TYPESAFE_PROJECT_ACCESSORS")

pluginManagement {
    repositories {
        google {
            mavenContent {
                includeGroupAndSubgroups("androidx")
                includeGroupAndSubgroups("com.android")
                includeGroupAndSubgroups("com.google")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        google {
            mavenContent {
                includeGroupAndSubgroups("androidx")
                includeGroupAndSubgroups("com.android")
                includeGroupAndSubgroups("com.google")
            }
        }
        mavenCentral()
    }
}

// Shared building blocks (no feature logic).
include(":core:model")
include(":core:designsystem")
include(":core:webview")

// One module per feature: domain/ + data/ + ui/ inside each.
include(":feature:home")
include(":feature:inperson")
include(":feature:digital")
include(":feature:settings")

// Shared app shell (navigation, theme switch, Koin graph) consumed by every platform entry point.
include(":composeApp")

// Platform entry points.
include(":androidApp")
include(":webApp")
