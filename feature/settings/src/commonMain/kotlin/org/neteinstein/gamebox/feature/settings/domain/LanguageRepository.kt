package org.neteinstein.gamebox.feature.settings.domain

import kotlinx.coroutines.flow.StateFlow
import org.neteinstein.gamebox.core.model.AppLanguage

/**
 * The user’s in-app language choice, persisted across launches. `null` means "follow the device
 * language"; the app shell resolves that into the language actually used for UI and content.
 */
interface LanguageRepository {
    val language: StateFlow<AppLanguage?>

    fun setLanguage(language: AppLanguage?)
}
