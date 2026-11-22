package com.neteinstein.gatherbox.feature.home.domain

/**
 * How many games each half of the app holds, for the landing cards. Implemented in the app shell
 * (composeApp/di) on top of the in-person and digital repositories, so this feature does not
 * depend on the other features.
 */
interface PlayCountsProvider {
    suspend fun inPersonCount(): Int

    suspend fun digitalCount(): Int
}

data class PlayCounts(
    val inPerson: Int,
    val digital: Int,
)

class GetPlayCountsUseCase(
    private val provider: PlayCountsProvider,
) {
    suspend operator fun invoke(): PlayCounts = PlayCounts(provider.inPersonCount(), provider.digitalCount())
}
