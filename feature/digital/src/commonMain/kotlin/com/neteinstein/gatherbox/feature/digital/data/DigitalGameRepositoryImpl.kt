package com.neteinstein.gatherbox.feature.digital.data

import com.neteinstein.gatherbox.core.model.DigitalGame
import com.neteinstein.gatherbox.core.model.LanguageProvider
import com.neteinstein.gatherbox.feature.digital.domain.DigitalGameRepository

class DigitalGameRepositoryImpl(
    private val languageProvider: LanguageProvider,
) : DigitalGameRepository {
    override suspend fun games(): List<DigitalGame> = DigitalGameCatalog.games(languageProvider.current())

    override suspend fun game(id: String): DigitalGame? = games().firstOrNull { it.id == id }
}
