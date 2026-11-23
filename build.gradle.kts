import org.jlleitschuh.gradle.ktlint.KtlintExtension
import org.jlleitschuh.gradle.ktlint.reporter.ReporterType

plugins {
    alias(libs.plugins.kotlin.multiplatform) apply false
    alias(libs.plugins.kotlin.serialization) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.compose.multiplatform) apply false
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.kmp.library) apply false
    alias(libs.plugins.ktlint) apply false
    // Applied for real: the root project merges the coverage of every module with tests.
    alias(libs.plugins.kover)
}

// ktlint (official style + Compose rules) on every project, including this build script.
// `./gradlew ktlintCheck` is the CI gate, `./gradlew ktlintFormat` fixes what it can.
val ktlintVersion = libs.versions.ktlint.get()
val composeRules = libs.compose.rules.ktlint
allprojects {
    apply(plugin = "org.jlleitschuh.gradle.ktlint")
    extensions.configure<KtlintExtension> {
        version.set(ktlintVersion)
        reporters {
            reporter(ReporterType.PLAIN)
            reporter(ReporterType.CHECKSTYLE)
        }
        filter {
            // Compose resource accessors and other generated sources are not ours to style.
            exclude { entry -> entry.file.path.contains("${File.separatorChar}generated${File.separatorChar}") }
            exclude { entry -> entry.file.path.contains("${File.separatorChar}build${File.separatorChar}") }
        }
    }
    dependencies {
        "ktlintRuleset"(composeRules)
    }
}

dependencies {
    kover(projects.core.model)
    kover(projects.feature.home)
    kover(projects.feature.inperson)
    kover(projects.feature.digital)
    kover(projects.feature.settings)
    kover(projects.composeApp)
}

kover {
    reports {
        filters {
            excludes {
                // Compose UI is verified by eye and screenshots, not by JVM unit tests; generated
                // resource accessors are not ours. Coverage gates the domain/data/ViewModel code.
                annotatedBy("androidx.compose.runtime.Composable")
                packages("*.resources")
                classes("*ComposableSingletons*", "*.ui.screens.*Kt", "*.ui.components.*Kt", "*.ui.theme.*Kt")
            }
        }
        verify {
            rule {
                minBound(80)
            }
        }
    }
}
