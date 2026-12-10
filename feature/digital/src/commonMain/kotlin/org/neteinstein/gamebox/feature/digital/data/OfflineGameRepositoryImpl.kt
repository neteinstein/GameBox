package org.neteinstein.gamebox.feature.digital.data

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.http.HttpHeaders
import io.ktor.http.isSuccess
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import okio.ByteString.Companion.encodeUtf8
import okio.ByteString.Companion.toByteString
import okio.FileSystem
import okio.IOException
import okio.Path
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.core.webview.isSafeCopyPath
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.domain.LocalCopyInfo
import org.neteinstein.gamebox.feature.digital.domain.OfflineGameRepository
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome
import org.neteinstein.gamebox.feature.digital.resources.Res

/** Where this platform keeps downloaded copies (Android: no-backup files; iOS: caches). */
class OfflineGameStorage(
    val fileSystem: FileSystem,
    val root: Path,
)

/** The copies bundled in the app: composeResources/files/games/<id>/ (scripts/bundle_games.py). */
fun interface BundledGames {
    suspend fun read(
        gameId: String,
        path: String,
    ): ByteArray?
}

object ResourceBundledGames : BundledGames {
    @OptIn(ExperimentalResourceApi::class)
    override suspend fun read(
        gameId: String,
        path: String,
    ): ByteArray? =
        try {
            Res.readBytes("files/games/$gameId/$path")
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // Not in the bundle (MissingResourceException).
            null
        }
}

/**
 * Keeps each game's newest copy on the device. Layout under [OfflineGameStorage.root]:
 *
 *     <id>/current      the name of the version folder in use
 *     <id>/v-<hash>/    a complete, verified copy, with its offline.json
 *     <id>/staging/     a download in progress
 *
 * A download only becomes current once every file matched its SHA-256, so a dropped connection
 * or a site caught mid-deploy leaves the previous copy in use. Files whose SHA-256 the copy on
 * the device already has are copied over instead of downloaded. A version folder a game was
 * opened from stays until the next app start, so a game that's playing never loses its files.
 *
 * @param storage null where the platform keeps no downloads (web): there the bundled copy is used.
 */
class OfflineGameRepositoryImpl(
    private val storage: Lazy<OfflineGameStorage?>,
    private val http: HttpClient,
    private val bundled: BundledGames = ResourceBundledGames,
    private val io: CoroutineDispatcher = Dispatchers.Default,
) : OfflineGameRepository {
    /** One refresh at a time. */
    private val refreshLock = Mutex()

    /** Guards the current pointers, [inUse] and the deletion of old versions. Held briefly. */
    private val stateLock = Mutex()

    /** Version folders opened by a game in this process: never deleted under it. */
    private val inUse = mutableSetOf<Path>()

    override suspend fun localCopy(gameId: String): GameFiles {
        val store = storage.value
        val dir =
            if (store != null && isSafeId(gameId)) {
                stateLock.withLock { store.currentDir(gameId)?.also { inUse += it } }
            } else {
                null
            }
        return if (store != null && dir != null) {
            GameFiles { path -> if (isSafeCopyPath(path)) store.readOrNull(dir / path) else null }
        } else {
            GameFiles { path -> if (isSafeCopyPath(path)) bundled.read(gameId, path) else null }
        }
    }

    override suspend fun copyInfo(gameId: String): LocalCopyInfo? {
        if (!isSafeId(gameId)) return null
        val store = storage.value
        val dir = if (store != null) stateLock.withLock { store.currentDir(gameId) } else null
        val manifest =
            parseManifest(if (store != null && dir != null) store.readOrNull(dir / MANIFEST) else bundled.read(gameId, MANIFEST))
                ?: return null
        return LocalCopyInfo(
            version = manifest.label?.takeIf { it.isNotBlank() } ?: manifest.version,
            updatedOn = manifest.updated?.takeIf { ISO_DATE.containsMatchIn(it) }?.take(10),
            downloaded = dir != null,
        )
    }

    override suspend fun refresh(games: List<DigitalGame>): RefreshOutcome {
        val store = storage.value ?: return RefreshOutcome.UNSUPPORTED
        if (games.isEmpty()) return RefreshOutcome.CHECKED
        return refreshLock.withLock {
            var reached = false
            for (game in games) {
                if (isSafeId(game.id) && game.playUrl.endsWith('/') && store.updateCopy(game)) reached = true
            }
            if (reached) RefreshOutcome.CHECKED else RefreshOutcome.UNREACHABLE
        }
    }

    /** Updates one game's copy. Returns whether the game's site answered. */
    private suspend fun OfflineGameStorage.updateCopy(game: DigitalGame): Boolean {
        val manifestBytes =
            try {
                fetch(game.playUrl + MANIFEST)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                return false
            }
        // Not published (404) or not a valid manifest: keep the copy there is.
        val remote = parseManifest(manifestBytes) ?: return true
        val localDir = stateLock.withLock { currentDir(game.id) }
        val local = parseManifest(if (localDir != null) readOrNull(localDir / MANIFEST) else bundled.read(game.id, MANIFEST))
        if (local?.version == remote.version) return true

        val gameDir = root / game.id
        val staging = gameDir / STAGING
        try {
            withContext(io) {
                fileSystem.deleteRecursively(staging)
                fileSystem.createDirectories(staging)
            }
            val onDevice = local?.files.orEmpty().associateBy { it.sha256 }
            for (file in remote.files) {
                val known = onDevice[file.sha256]
                val reused = known?.let { if (localDir != null) readOrNull(localDir / it.path) else bundled.read(game.id, it.path) }
                val bytes = reused?.takeIf { it.matches(file) } ?: fetch(game.playUrl + file.path)?.takeIf { it.matches(file) }
                // Missing, or the site is mid-deploy: try again next time.
                if (bytes == null) {
                    withContext(io) { fileSystem.deleteRecursively(staging) }
                    return true
                }
                write(staging / file.path, bytes)
            }
            write(staging / MANIFEST, manifestBytes!!)
            stateLock.withLock { install(game.id, staging, remote.version) }
        } catch (e: CancellationException) {
            // The next refresh clears the staging folder.
            throw e
        } catch (e: Exception) {
            // Connection lost mid-download, or storage full: keep the copy there is.
            runCatching { withContext(io) { fileSystem.deleteRecursively(staging) } }
        }
        return true
    }

    /** Makes the verified [staging] folder the game's current copy and deletes the versions no game uses. */
    private suspend fun OfflineGameStorage.install(
        gameId: String,
        staging: Path,
        version: String,
    ) = withContext(io) {
        val gameDir = root / gameId
        val name =
            VERSION_PREFIX +
                version
                    .encodeUtf8()
                    .sha256()
                    .hex()
                    .take(16)
        val target = gameDir / name
        if (target in inUse && fileSystem.exists(target)) {
            // A game is playing this very version: it's complete, keep it.
            fileSystem.deleteRecursively(staging)
        } else {
            fileSystem.deleteRecursively(target)
            fileSystem.atomicMove(staging, target)
        }
        val pointer = gameDir / CURRENT_TMP
        fileSystem.write(pointer) { writeUtf8(name) }
        fileSystem.atomicMove(pointer, gameDir / CURRENT)
        fileSystem
            .list(gameDir)
            .filter { it.name.startsWith(VERSION_PREFIX) && it.name != name && it !in inUse }
            .forEach { fileSystem.deleteRecursively(it) }
    }

    /** The folder of the game's current downloaded copy, or null when there's none (or it's damaged). */
    private suspend fun OfflineGameStorage.currentDir(gameId: String): Path? =
        withContext(io) {
            val gameDir = root / gameId
            val name = readOrNullBlocking(gameDir / CURRENT)?.decodeToString()?.trim() ?: return@withContext null
            if (!name.startsWith(VERSION_PREFIX) || !isSafeCopyPath(name)) return@withContext null
            val dir = gameDir / name
            dir.takeIf { fileSystem.exists(it / MANIFEST) }
        }

    private suspend fun OfflineGameStorage.readOrNull(path: Path): ByteArray? = withContext(io) { readOrNullBlocking(path) }

    private fun OfflineGameStorage.readOrNullBlocking(path: Path): ByteArray? =
        try {
            if (fileSystem.exists(path)) fileSystem.read(path) { readByteArray() } else null
        } catch (e: IOException) {
            null
        }

    private suspend fun OfflineGameStorage.write(
        path: Path,
        bytes: ByteArray,
    ) = withContext(io) {
        path.parent?.let { fileSystem.createDirectories(it) }
        fileSystem.write(path) { write(bytes) }
    }

    /** The body of a successful GET, or null for an HTTP error. Throws when the site can't be reached. */
    private suspend fun fetch(url: String): ByteArray? {
        val response = http.get(url) { header(HttpHeaders.CacheControl, "no-cache") }
        return if (response.status.isSuccess()) response.body<ByteArray>() else null
    }

    private fun ByteArray.matches(file: OfflineFile) = size.toLong() == file.size && toByteString().sha256().hex() == file.sha256

    private fun isSafeId(gameId: String) = '/' !in gameId && isSafeCopyPath(gameId)

    private companion object {
        val ISO_DATE = Regex("^\\d{4}-\\d{2}-\\d{2}")
        const val CURRENT = "current"
        const val CURRENT_TMP = "current.tmp"
        const val STAGING = "staging"
        const val VERSION_PREFIX = "v-"
    }
}
