package org.neteinstein.gamebox.core.model

enum class DigitalSection { EDUCATION, FESTIVE }

/**
 * A browser game from pedrovicente.pt/my-games, played inside the app's web view. [iconKey] is a
 * stable key the UI maps to a bundled icon, so this model stays free of Compose types.
 * [minAge]..[maxAge] is the age it's for; [NO_MAX_AGE] means "and up". [iconUrl] is the icon on
 * pedrovicente.pt, for games that came from the site's feed; null for the bundled list.
 */
data class DigitalGame(
    val id: String,
    val title: String,
    val description: String,
    val playUrl: String,
    val section: DigitalSection,
    val minPlayers: Int?,
    val maxPlayers: Int?,
    val iconKey: String,
    val minAge: Int,
    val maxAge: Int,
    val iconUrl: String? = null,
) {
    companion object {
        /** A [maxAge] of 99 means the game has no upper age. */
        const val NO_MAX_AGE = 99
    }
}
