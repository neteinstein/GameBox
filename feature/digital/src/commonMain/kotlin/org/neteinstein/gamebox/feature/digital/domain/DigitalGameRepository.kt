package org.neteinstein.gamebox.feature.digital.domain

import org.neteinstein.gamebox.core.model.DigitalGame

interface DigitalGameRepository {
    suspend fun games(): List<DigitalGame>

    suspend fun game(id: String): DigitalGame?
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
