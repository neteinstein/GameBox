package org.neteinstein.gamebox.app.data

import androidx.compose.ui.text.intl.Locale
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.settings.domain.LanguageRepository

/**
 * The language the content is shown in: the user's choice in Settings, or else the device's
 * (via Compose's multiplatform Locale, no expect/actual needed).
 */
class AppLanguageProvider(
    private val repository: LanguageRepository,
    private val deviceLanguage: () -> AppLanguage = { AppLanguage.fromTag(Locale.current.language) },
) : LanguageProvider {
    override fun current(): AppLanguage = repository.language.value ?: deviceLanguage()
}
