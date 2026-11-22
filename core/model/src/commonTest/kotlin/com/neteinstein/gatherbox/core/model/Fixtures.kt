package com.neteinstein.gatherbox.core.model

internal fun game(
    id: String = "g",
    title: String = "Game",
    categoryId: String = "family",
    materials: List<String> = listOf("Cups"),
    facets: GameFacets = facets(),
    originalTitle: String? = null,
) = InPersonGame(
    id = id,
    number = 1,
    categoryId = categoryId,
    title = title,
    originalTitle = originalTitle,
    group = "2 to 4 players",
    age = "6+",
    duration = "2 min",
    where = "Indoors",
    goal = null,
    materials = materials,
    setup = emptyList(),
    rules = listOf("Play."),
    variations = emptyList(),
    extraSections = emptyList(),
    videos = emptyList(),
    imageUrl = "https://example.com/$id.webp",
    facets = facets,
)

internal fun facets(
    indoor: Boolean = true,
    outdoor: Boolean = false,
    minAge: Int = 6,
    maxPlayers: Int = 4,
    pairs: Boolean = false,
    needsMaterials: Boolean = true,
) = GameFacets(indoor, outdoor, minAge, maxPlayers, pairs, needsMaterials)
