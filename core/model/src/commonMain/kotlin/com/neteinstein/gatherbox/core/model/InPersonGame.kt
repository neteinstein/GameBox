package com.neteinstein.gatherbox.core.model

/**
 * A physical party game from the pedrovicente.pt guide. Every text field is copied verbatim from
 * the source page (docs/source/games.<lang>.html) in the user's language; only [facets] is derived.
 */
data class InPersonGame(
    val id: String,
    val number: Int,
    val categoryId: String,
    val title: String,
    val originalTitle: String?,
    val group: String,
    val age: String,
    val duration: String,
    val where: String,
    val goal: String?,
    val materials: List<String>,
    val setup: List<String>,
    val rules: List<String>,
    val variations: List<String>,
    val extraSections: List<GameSection>,
    val videos: List<VideoLink>,
    val imageUrl: String,
    val facets: GameFacets,
)

/** A game-specific block with its own heading (e.g. the rounds of a quiz). */
data class GameSection(
    val title: String,
    val items: List<String>,
)

data class VideoLink(
    val url: String,
    val label: String,
)

/** Language-neutral filter data, computed by scripts/extract_games.py from the English card. */
data class GameFacets(
    val indoor: Boolean,
    val outdoor: Boolean,
    val minAge: Int,
    val maxPlayers: Int,
    val pairs: Boolean,
    val needsMaterials: Boolean,
)

data class Category(
    val id: String,
    val emoji: String,
    val title: String,
    val shortTitle: String,
    val description: String,
    val gameCount: Int,
)
