package org.neteinstein.gamebox.feature.digital.data

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository

/**
 * Serves the newest list it has: the feed fetched from pedrovicente.pt, else the last one cached,
 * else the list bundled with the app ([DigitalGameCatalog]). A feed that fails to download or parse
 * never replaces a good list.
 */
class DigitalGameRepositoryImpl(
    private val languageProvider: LanguageProvider,
    private val fetcher: DigitalCatalogFetcher,
    private val cache: DigitalCatalogCache,
) : DigitalGameRepository {
    private val mutex = Mutex()
    private var loaded = false
    private var remote: RemoteCatalog? = null
    private var remoteRaw: String? = null

    override suspend fun games(): List<DigitalGame> {
        val language = languageProvider.current()
        return current()?.games(language) ?: DigitalGameCatalog.games(language)
    }

    override suspend fun game(id: String): DigitalGame? = games().firstOrNull { it.id == id }

    override suspend fun refresh(): Boolean {
        val raw =
            try {
                fetcher.fetch()
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                return false
            }
        val parsed = RemoteCatalog.parse(raw) ?: return false
        return mutex.withLock {
            loadCacheLocked()
            if (raw == remoteRaw) return@withLock false
            remote = parsed
            remoteRaw = raw
            cache.write(raw)
            true
        }
    }

    private suspend fun current(): RemoteCatalog? =
        mutex.withLock {
            loadCacheLocked()
            remote
        }

    private fun loadCacheLocked() {
        if (loaded) return
        loaded = true
        val raw = cache.read() ?: return
        RemoteCatalog.parse(raw)?.let {
            remote = it
            remoteRaw = raw
        }
    }
}
