package com.neteinstein.gatherbox.app.data

import androidx.compose.ui.text.intl.Locale
import com.neteinstein.gatherbox.core.model.AppLanguage
import com.neteinstein.gatherbox.core.model.LanguageProvider

/** The device's current language, via Compose's multiplatform Locale (no expect/actual needed). */
class DeviceLanguageProvider : LanguageProvider {
    override fun current(): AppLanguage = AppLanguage.fromTag(Locale.current.language)
}
