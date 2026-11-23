package org.neteinstein.gamebox.feature.inperson.data

import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.Category
import org.neteinstein.gamebox.core.model.InPersonGame
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.inperson.domain.InPersonGameRepository

/**
 * Parses the bundled catalog once per language (off the main thread: Default, since parsing is CPU
 * work and Dispatchers.IO does not exist on wasm) and keeps it in memory (~0.4 MB of JSON). If the
 * device language changes while the app runs, the next call loads the other language.
 */
class InPersonGameRepositoryImpl(
    private val dataSource: GameCatalogDataSource,
    private val languageProvider: LanguageProvider,
    private val dispatcher: CoroutineDispatcher = Dispatchers.Default,
) : InPersonGameRepository {
    private val mutex = Mutex()
    private var cached: Pair<AppLanguage, Catalog>? = null

    private suspend fun catalog(): Catalog {
        val language = languageProvider.current()
        return mutex.withLock {
            cached?.takeIf { it.first == language }?.second
                ?: withContext(dispatcher) { CatalogParser.parse(dataSource.load(language)) }
                    .also { cached = language to it }
        }
    }

    override suspend fun categories(): List<Category> = catalog().categories

    override suspend fun games(): List<InPersonGame> = catalog().games

    override suspend fun game(id: String): InPersonGame? = catalog().game(id)

    override suspend fun category(id: String): Category? = catalog().category(id)
}
