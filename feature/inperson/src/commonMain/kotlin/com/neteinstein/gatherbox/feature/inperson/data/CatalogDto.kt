package com.neteinstein.gatherbox.feature.inperson.data

import kotlinx.serialization.Serializable

/**
 * Shape of composeResources/files/games.<lang>.json, written by scripts/extract_games.py.
 * Change both together.
 */
@Serializable
internal data class CatalogDto(
    val language: String,
    val source: String,
    val categories: List<CategoryDto>,
)

@Serializable
internal data class CategoryDto(
    val id: String,
    val emoji: String,
    val title: String,
    val shortTitle: String,
    val description: String,
    val games: List<GameDto>,
)

@Serializable
internal data class GameDto(
    val id: String,
    val number: Int,
    val title: String,
    val originalTitle: String? = null,
    val group: String,
    val age: String,
    val duration: String,
    val where: String,
    val goal: String? = null,
    val materials: List<String> = emptyList(),
    val setup: List<String> = emptyList(),
    val rules: List<String> = emptyList(),
    val variations: List<String> = emptyList(),
    val extraSections: List<SectionDto> = emptyList(),
    val videos: List<VideoDto> = emptyList(),
    val imageUrl: String,
    val facets: FacetsDto,
)

@Serializable
internal data class SectionDto(
    val title: String,
    val items: List<String>,
)

@Serializable
internal data class VideoDto(
    val url: String,
    val label: String,
)

@Serializable
internal data class FacetsDto(
    val indoor: Boolean,
    val outdoor: Boolean,
    val minAge: Int,
    val maxPlayers: Int,
    val pairs: Boolean,
    val needsMaterials: Boolean,
)
