package org.neteinstein.gamebox.app.data

import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository
import org.neteinstein.gamebox.feature.home.domain.PlayCountsProvider
import org.neteinstein.gamebox.feature.inperson.domain.InPersonGameRepository

/** Bridges the home feature to the other two without the features depending on each other. */
class PlayCountsProviderImpl(
    private val inPerson: InPersonGameRepository,
    private val digital: DigitalGameRepository,
) : PlayCountsProvider {
    override suspend fun inPersonCount(): Int = inPerson.categories().sumOf { it.gameCount }

    override suspend fun digitalCount(): Int = digital.games().size
}
