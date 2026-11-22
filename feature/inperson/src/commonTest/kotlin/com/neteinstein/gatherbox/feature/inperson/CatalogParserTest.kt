package com.neteinstein.gatherbox.feature.inperson

import com.neteinstein.gatherbox.feature.inperson.data.CatalogParser
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class CatalogParserTest {
    private val catalog = CatalogParser.parse(catalogJson())

    @Test
    fun mapsCategoriesWithTheirGameCounts() {
        assertEquals(listOf("christmas-and-family", "camp"), catalog.categories.map { it.id })
        assertEquals(listOf(2, 1), catalog.categories.map { it.gameCount })
        assertEquals("🎄", catalog.categories.first().emoji)
        assertEquals("Family", catalog.categories.first().shortTitle)
    }

    @Test
    fun flattensGamesInCatalogOrderAndTagsTheirCategory() {
        assertEquals(listOf("sweater", "falling-stick", "tag"), catalog.games.map { it.id })
        assertEquals("camp", catalog.game("tag")?.categoryId)
    }

    @Test
    fun keepsEveryTextFieldVerbatim() {
        val g = catalog.game("sweater")!!
        assertEquals("Sweater Without Dropping the Balloon", g.title)
        assertEquals("Ponerse el suéter (ES)", g.originalTitle)
        assertEquals(listOf("1 sweater per player", "1 balloon per player"), g.materials)
        assertEquals(listOf("Throw the balloon.", "Put the sweater on."), g.rules)
        assertEquals("Round 1", g.extraSections.single().title)
        assertEquals("@someone", g.videos.single().label)
        assertEquals(4, g.facets.maxPlayers)
    }

    @Test
    fun optionalFieldsDefaultWhenMissing() {
        val g = catalog.game("tag")!!
        assertNull(g.originalTitle)
        assertNull(g.goal)
        assertEquals(emptyList(), g.materials)
        assertEquals(emptyList(), g.videos)
        assertEquals("Catch it.", catalog.game("falling-stick")?.goal)
    }

    @Test
    fun unknownIdsResolveToNull() {
        assertNull(catalog.game("nope"))
        assertNull(catalog.category("nope"))
    }
}
