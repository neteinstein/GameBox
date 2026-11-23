package com.neteinstein.gatherbox.feature.inperson

import com.neteinstein.gatherbox.core.model.AppLanguage
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.GameFacets
import com.neteinstein.gatherbox.core.model.InPersonGame
import com.neteinstein.gatherbox.feature.inperson.data.GameCatalogDataSource
import com.neteinstein.gatherbox.feature.inperson.domain.InPersonGameRepository

/** Catalog JSON in the exact shape scripts/extract_games.py writes. */
internal fun catalogJson(
    language: String = "en",
    familyTitle: String = "Family",
) = """
{
 "language": "$language",
 "source": "https://www.pedrovicente.pt/games",
 "categories": [
  {
   "id": "christmas-and-family", "emoji": "🎄", "title": "$familyTitle Games", "shortTitle": "$familyTitle",
   "description": "Quick parlour games.",
   "games": [
    {
     "id": "sweater", "number": 1, "title": "Sweater Without Dropping the Balloon",
     "originalTitle": "Ponerse el suéter (ES)", "group": "2 to 4 players at a time", "age": "8+",
     "duration": "1 to 2 min per round", "where": "Indoors", "goal": null,
     "materials": ["1 sweater per player", "1 balloon per player"], "setup": ["Clear space."],
     "rules": ["Throw the balloon.", "Put the sweater on."], "variations": ["Add a beanie."],
     "extraSections": [{"title": "Round 1", "items": ["Question"]}],
     "videos": [{"url": "https://www.instagram.com/reel/DSHf1UqiKY8/", "label": "@someone"}],
     "imageUrl": "https://www.pedrovicente.pt/_astro/sweater.webp",
     "facets": {"indoor": true, "outdoor": false, "minAge": 8, "maxPlayers": 4, "pairs": false, "needsMaterials": true}
    },
    {
     "id": "falling-stick", "number": 9, "title": "Falling Stick", "originalTitle": null,
     "group": "6 to 15 players", "age": "8+", "duration": "5 to 10 min", "where": "Indoors or outdoors",
     "goal": "Catch it.", "materials": [], "setup": [], "rules": ["Catch the stick."], "variations": [],
     "extraSections": [], "videos": [], "imageUrl": "https://www.pedrovicente.pt/_astro/falling-stick.webp",
     "facets": {"indoor": true, "outdoor": true, "minAge": 8, "maxPlayers": 15, "pairs": false, "needsMaterials": false}
    }
   ]
  },
  {
   "id": "camp", "emoji": "⛺", "title": "Large Groups", "shortTitle": "Large groups", "description": "Crowds.",
   "games": [
    {
     "id": "tag", "number": 200, "title": "Giant Tag", "group": "Everyone at once", "age": "5+",
     "duration": "10 min", "where": "Outdoors", "rules": ["Run."], "imageUrl": "https://www.pedrovicente.pt/_astro/tag.webp",
     "facets": {"indoor": false, "outdoor": true, "minAge": 5, "maxPlayers": 0, "pairs": false, "needsMaterials": false}
    }
   ]
  }
 ]
}
"""

internal class FakeCatalogDataSource : GameCatalogDataSource {
    val loads = mutableListOf<AppLanguage>()

    override suspend fun load(language: AppLanguage): String {
        loads += language
        return catalogJson(language.tag, familyTitle = if (language == AppLanguage.PT) "Família" else "Family")
    }
}

internal fun facets(
    indoor: Boolean = true,
    outdoor: Boolean = false,
    minAge: Int = 6,
    maxPlayers: Int = 4,
    needsMaterials: Boolean = true,
) = GameFacets(indoor, outdoor, minAge, maxPlayers, pairs = false, needsMaterials = needsMaterials)

internal fun game(
    id: String,
    categoryId: String = "family",
    title: String = id,
    facets: GameFacets = facets(),
) = InPersonGame(
    id = id,
    number = 1,
    categoryId = categoryId,
    title = title,
    originalTitle = null,
    group = "2 to 4",
    age = "6+",
    duration = "2 min",
    where = "Indoors",
    goal = null,
    materials = emptyList(),
    setup = emptyList(),
    rules = listOf("Play."),
    variations = emptyList(),
    extraSections = emptyList(),
    videos = emptyList(),
    imageUrl = "https://example.com/$id.webp",
    facets = facets,
)

internal class FakeRepository(
    private val games: List<InPersonGame>,
    private val categories: List<Category> =
        games.map { it.categoryId }.distinct().map { id ->
            Category(id, "🎲", id, id, "", games.count { it.categoryId == id })
        },
) : InPersonGameRepository {
    override suspend fun categories() = categories

    override suspend fun games() = games

    override suspend fun game(id: String) = games.firstOrNull { it.id == id }

    override suspend fun category(id: String) = categories.firstOrNull { it.id == id }
}
