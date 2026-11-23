package com.neteinstein.gatherbox.core.model

enum class Place { INDOORS, OUTDOORS }

/** Group sizes offered as filter chips. */
enum class GroupSize { PAIRS, SMALL, LARGE }

/**
 * The age of the youngest player. A game fits when its minimum age is at most this value, so
 * [ADULTS] matches every game.
 */
enum class YoungestPlayer(
    val age: Int,
) {
    AGE_5(5),
    AGE_8(8),
    AGE_12(12),
    ADULTS(18),
}

/** Everything the in-person catalog can be narrowed by. The default filter matches every game. */
data class GameFilter(
    val query: String = "",
    val categoryId: String? = null,
    val place: Place? = null,
    val youngestPlayer: YoungestPlayer? = null,
    val groupSize: GroupSize? = null,
    val noMaterialsOnly: Boolean = false,
) {
    val hasRefinements: Boolean
        get() = place != null || youngestPlayer != null || groupSize != null || noMaterialsOnly

    val isActive: Boolean
        get() = query.isNotBlank() || hasRefinements

    fun matches(game: InPersonGame): Boolean =
        (categoryId == null || game.categoryId == categoryId) &&
            (place == null || game.facets.fits(place)) &&
            (youngestPlayer == null || game.facets.minAge <= youngestPlayer.age) &&
            (groupSize == null || game.facets.fits(groupSize)) &&
            (!noMaterialsOnly || !game.facets.needsMaterials) &&
            matchesQuery(game)

    private fun matchesQuery(game: InPersonGame): Boolean {
        val terms = query.normalizedForSearch().split(' ').filter { it.isNotBlank() }
        if (terms.isEmpty()) return true
        val haystack =
            buildString {
                append(game.title).append(' ')
                game.originalTitle?.let { append(it).append(' ') }
                game.materials.forEach { append(it).append(' ') }
            }.normalizedForSearch()
        return terms.all { it in haystack }
    }
}

fun GameFacets.fits(place: Place): Boolean =
    when (place) {
        Place.INDOORS -> indoor
        Place.OUTDOORS -> outdoor
    }

fun GameFacets.fits(size: GroupSize): Boolean =
    when (size) {
        GroupSize.PAIRS -> pairs || maxPlayers == 2

        GroupSize.SMALL -> maxPlayers in 1..8 && !pairs

        // "Everyone at once" and similar cards carry no number: they scale to any crowd.
        GroupSize.LARGE -> maxPlayers >= 10 || (maxPlayers == 0 && !pairs)
    }
