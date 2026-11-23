package org.neteinstein.gamebox.app.data

import androidx.compose.ui.text.intl.Locale
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.LanguageProvider

/** The device's current language, via Compose's multiplatform Locale (no expect/actual needed). */
class DeviceLanguageProvider : LanguageProvider {
    override fun current(): AppLanguage = AppLanguage.fromTag(Locale.current.language)
}
