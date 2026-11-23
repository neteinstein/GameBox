package com.neteinstein.gatherbox.feature.inperson.data

import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFacets
import com.neteinstein.gatherbox.core.model.GameSection
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.core.model.VideoLink
import kotlinx.serialization.json.Json

/** The parsed catalog of one language. */
internal class Catalog(
    val categories: List<Category>,
    val games: List<InPersonGame>,
) {
    private val gamesById = games.associateBy { it.id }
    private val categoriesById = categories.associateBy { it.id }

    fun game(id: String): InPersonGame? = gamesById[id]

    fun category(id: String): Category? = categoriesById[id]
}

internal object CatalogParser {
    private val json = Json { ignoreUnknownKeys = true }

    fun parse(raw: String): Catalog = map(json.decodeFromString(CatalogDto.serializer(), raw))

    fun map(dto: CatalogDto): Catalog {
        val categories =
            dto.categories.map { c ->
                Category(
                    id = c.id,
                    emoji = c.emoji,
                    title = c.title,
                    shortTitle = c.shortTitle,
                    description = c.description,
                    gameCount = c.games.size,
                )
            }
        val games = dto.categories.flatMap { c -> c.games.map { it.toDomain(c.id) } }
        return Catalog(categories, games)
    }

    private fun GameDto.toDomain(categoryId: String) =
        InPersonGame(
            id = id,
            number = number,
            categoryId = categoryId,
            title = title,
            originalTitle = originalTitle,
            group = group,
            age = age,
            duration = duration,
            where = where,
            goal = goal,
            materials = materials,
            setup = setup,
            rules = rules,
            variations = variations,
            extraSections = extraSections.map { GameSection(it.title, it.items) },
            videos = videos.map { VideoLink(it.url, it.label) },
            imageUrl = imageUrl,
            facets =
                GameFacets(
                    indoor = facets.indoor,
                    outdoor = facets.outdoor,
                    minAge = facets.minAge,
                    maxPlayers = facets.maxPlayers,
                    pairs = facets.pairs,
                    needsMaterials = facets.needsMaterials,
                ),
        )
}
