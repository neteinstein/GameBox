// Compose Multiplatform has no public API to override the language its resource lookups
// (stringResource, painterResource, …) resolve against: they always follow the OS/browser locale
// (CMP-2870 / compose-multiplatform#4347). The one seam, the LocalComposeEnvironment
// CompositionLocal every resource getter reads, is `internal` to components-resources, hence the
// suppressions. Same approach as neteinstein/familyMoments. If a Compose Multiplatform bump breaks
// this file, re-check ResourceEnvironment.kt in that version's components-resources sources.
@file:Suppress("INVISIBLE_REFERENCE", "INVISIBLE_MEMBER")

package org.neteinstein.gamebox.core.designsystem.locale

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalDensity
import org.jetbrains.compose.resources.ComposeEnvironment
import org.jetbrains.compose.resources.DensityQualifier
import org.jetbrains.compose.resources.InternalResourceApi
import org.jetbrains.compose.resources.LanguageQualifier
import org.jetbrains.compose.resources.LocalComposeEnvironment
import org.jetbrains.compose.resources.RegionQualifier
import org.jetbrains.compose.resources.ResourceEnvironment
import org.jetbrains.compose.resources.ScriptQualifier
import org.jetbrains.compose.resources.ThemeQualifier

/**
 * Makes every resource lookup under [content] resolve against [languageTag] (ISO 639-1, e.g. "pt")
 * instead of the device locale. `null` leaves composition untouched (follow the device).
 */
@Composable
fun ProvideAppLanguage(
    languageTag: String?,
    content: @Composable () -> Unit,
) {
    if (languageTag == null) {
        content()
        return
    }
    val environment = remember(languageTag) { AppLanguageComposeEnvironment(languageTag) }
    CompositionLocalProvider(LocalComposeEnvironment provides environment, content = content)
}

/** compose-resources' DefaultComposeEnvironment with the language pinned (script/region cleared). */
private class AppLanguageComposeEnvironment(
    private val languageTag: String,
) : ComposeEnvironment {
    @OptIn(InternalResourceApi::class)
    @Composable
    override fun rememberEnvironment(): ResourceEnvironment {
        val isDark = isSystemInDarkTheme()
        val density = LocalDensity.current
        return remember(languageTag, isDark, density) {
            ResourceEnvironment(
                language = LanguageQualifier(languageTag),
                script = ScriptQualifier(""),
                region = RegionQualifier(""),
                theme = ThemeQualifier.selectByValue(isDark),
                density = DensityQualifier.selectByDensity(density.density),
            )
        }
    }
}
