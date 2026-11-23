package org.neteinstein.gamebox.feature.digital.data

import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository

class DigitalGameRepositoryImpl(
    private val languageProvider: LanguageProvider,
) : DigitalGameRepository {
    override suspend fun games(): List<DigitalGame> = DigitalGameCatalog.games(languageProvider.current())

    override suspend fun game(id: String): DigitalGame? = games().firstOrNull { it.id == id }
}
