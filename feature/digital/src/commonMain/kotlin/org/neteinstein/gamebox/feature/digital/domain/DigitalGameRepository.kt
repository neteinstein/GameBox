package org.neteinstein.gamebox.feature.digital.domain

import org.neteinstein.gamebox.core.model.DigitalGame

interface DigitalGameRepository {
    suspend fun games(): List<DigitalGame>

    suspend fun game(id: String): DigitalGame?

    /** Fetches the latest list from pedrovicente.pt. True if it changed what [games] returns. */
    suspend fun refresh(): Boolean
}

class GetDigitalGamesUseCase(
    private val repository: DigitalGameRepository,
) {
    suspend operator fun invoke(): List<DigitalGame> = repository.games()
}

class GetDigitalGameUseCase(
    private val repository: DigitalGameRepository,
) {
    suspend operator fun invoke(id: String): DigitalGame? = repository.game(id)
}

class RefreshDigitalGamesUseCase(
    private val repository: DigitalGameRepository,
) {
    suspend operator fun invoke(): Boolean = repository.refresh()
}
