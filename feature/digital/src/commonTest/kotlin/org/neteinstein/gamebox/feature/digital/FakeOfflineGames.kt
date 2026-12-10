package org.neteinstein.gamebox.feature.digital

import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.domain.LocalCopyInfo
import org.neteinstein.gamebox.feature.digital.domain.OfflineGameRepository
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome

/** Answers each refresh with the next of [outcomes] (then CHECKED); every copy holds "<id>:<path>". */
class FakeOfflineGames(
    vararg outcomes: RefreshOutcome,
) : OfflineGameRepository {
    private val outcomes = ArrayDeque(outcomes.toList())
    var refreshes = 0
        private set

    override suspend fun localCopy(gameId: String) = GameFiles { path -> "$gameId:$path".encodeToByteArray() }

    override suspend fun copyInfo(gameId: String) = LocalCopyInfo("1.0.0", "2026-12-10", downloaded = false)

    override suspend fun refresh(games: List<DigitalGame>): RefreshOutcome {
        refreshes++
        return outcomes.removeFirstOrNull() ?: RefreshOutcome.CHECKED
    }
}
