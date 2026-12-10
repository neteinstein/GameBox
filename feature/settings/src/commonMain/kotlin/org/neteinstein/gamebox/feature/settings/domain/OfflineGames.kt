package org.neteinstein.gamebox.feature.settings.domain

/**
 * A screen game's copy on the device, listed in Settings. Settings can't see the digital games
 * feature, so composeApp provides these (OfflineGamesProviderImpl).
 *
 * @param version the version as the game names it ("1.4.0 (a1b2c3d)"), or the copy's content hash.
 * @param updatedOn the day that version was published (YYYY-MM-DD), when the game says.
 * @param downloaded true for an update downloaded since install, false for the copy that came with the app.
 */
data class OfflineGame(
    val title: String,
    val version: String,
    val updatedOn: String?,
    val downloaded: Boolean,
)

fun interface OfflineGamesProvider {
    suspend fun offlineGames(): List<OfflineGame>
}

class GetOfflineGamesUseCase(
    private val provider: OfflineGamesProvider,
) {
    suspend operator fun invoke(): List<OfflineGame> = provider.offlineGames()
}
