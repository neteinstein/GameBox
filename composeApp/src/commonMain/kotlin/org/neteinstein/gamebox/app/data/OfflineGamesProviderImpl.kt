package org.neteinstein.gamebox.app.data

import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository
import org.neteinstein.gamebox.feature.digital.domain.OfflineGameRepository
import org.neteinstein.gamebox.feature.settings.domain.OfflineGame
import org.neteinstein.gamebox.feature.settings.domain.OfflineGamesProvider

/** Bridges the digital games' copies on the device to Settings (features don't see each other). */
class OfflineGamesProviderImpl(
    private val games: DigitalGameRepository,
    private val offline: OfflineGameRepository,
) : OfflineGamesProvider {
    override suspend fun offlineGames(): List<OfflineGame> =
        games.games().mapNotNull { game ->
            offline.copyInfo(game.id)?.let { OfflineGame(game.title, it.version, it.updatedOn, it.downloaded) }
        }
}
