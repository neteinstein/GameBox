package com.neteinstein.gatherbox.core.model

enum class DigitalSection { EDUCATION, FESTIVE }

/**
 * A browser game from pedrovicente.pt/my-games, played inside the app's web view. [iconKey] is a
 * stable key the UI maps to a bundled icon, so this model stays free of Compose types.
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
    val sourceUrl: String? = null,
)
