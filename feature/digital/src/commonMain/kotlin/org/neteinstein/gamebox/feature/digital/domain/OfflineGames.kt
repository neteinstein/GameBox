package org.neteinstein.gamebox.feature.digital.domain

import kotlinx.coroutines.delay
import org.neteinstein.gamebox.core.model.DigitalGame
import kotlin.time.ComparableTimeMark
import kotlin.time.Duration
import kotlin.time.Duration.Companion.hours
import kotlin.time.Duration.Companion.minutes
import kotlin.time.TimeSource

/** Files of a game's copy kept on the device, by path from the game's root ("index.html", "assets/app.js"). */
fun interface GameFiles {
    /** The file at [path], or null when the copy has no such file. */
    suspend fun read(path: String): ByteArray?
}

/**
 * The copies of the digital games kept on the device, played when a game's site can't be reached.
 * Each game ships a copy inside the app; while online, the app replaces it with the game's
 * current version as soon as the game publishes one (its offline.json, docs/offline-games.md).
 */
interface OfflineGameRepository {
    /** The newest copy of the game on the device: the last one downloaded, or the bundled one. */
    suspend fun localCopy(gameId: String): GameFiles

    /** Which version of the game is on the device, or null when there's no copy at all. */
    suspend fun copyInfo(gameId: String): LocalCopyInfo?

    /** Checks each game's site for a newer version and downloads it. Never throws for network errors. */
    suspend fun refresh(games: List<DigitalGame>): RefreshOutcome
}

/**
 * The version of a game's copy on the device.
 *
 * @param version the copy's version as the game names it ("1.4.0 (a1b2c3d)"), or its content hash.
 * @param updatedOn the day that version was published (YYYY-MM-DD), when the game says.
 * @param downloaded true for an update downloaded since install, false for the copy that came with the app.
 */
data class LocalCopyInfo(
    val version: String,
    val updatedOn: String?,
    val downloaded: Boolean,
)

enum class RefreshOutcome {
    /** This platform keeps no downloaded copies (web: the app's own site publishes them). */
    UNSUPPORTED,

    /** No game's site answered: most likely offline. */
    UNREACHABLE,

    /** At least one site answered; every game that published a newer version was updated. */
    CHECKED,
}

class GetLocalGameCopyUseCase(
    private val repository: OfflineGameRepository,
) {
    suspend operator fun invoke(gameId: String): GameFiles = repository.localCopy(gameId)
}

/**
 * Keeps the offline copies up to date while the app is in the foreground. Run it each time the
 * app comes to the foreground and cancel it when it goes to the background:
 * - it checks right away, unless a check reached the sites less than [interval] ago, first
 *   refreshing the list of games from pedrovicente.pt;
 * - while no site can be reached (offline), it tries again every [retryDelay], so the copies update
 *   soon after the connection returns, without waiting for the next app start.
 *
 * Remembers its last check, so register it as a single instance.
 */
class KeepOfflineGamesFreshUseCase(
    private val games: DigitalGameRepository,
    private val offline: OfflineGameRepository,
    private val timeSource: TimeSource.WithComparableMarks = TimeSource.Monotonic,
    private val interval: Duration = 1.hours,
    private val retryDelay: Duration = 1.minutes,
) {
    private var lastChecked: ComparableTimeMark? = null

    suspend operator fun invoke() {
        while (true) {
            val last = lastChecked
            if (last != null && last.elapsedNow() < interval) return
            // The list first, so a game just added on pedrovicente.pt gets its offline copy too.
            games.refresh()
            when (offline.refresh(games.games())) {
                RefreshOutcome.UNSUPPORTED -> {
                    return
                }

                RefreshOutcome.CHECKED -> {
                    lastChecked = timeSource.markNow()
                    return
                }

                RefreshOutcome.UNREACHABLE -> {
                    delay(retryDelay)
                }
            }
        }
    }
}
