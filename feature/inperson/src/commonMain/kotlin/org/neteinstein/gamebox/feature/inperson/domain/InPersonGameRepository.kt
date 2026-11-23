package org.neteinstein.gamebox.feature.inperson.domain

import org.neteinstein.gamebox.core.model.Category
import org.neteinstein.gamebox.core.model.InPersonGame

/** The in-person catalog in the device language. */
interface InPersonGameRepository {
    suspend fun categories(): List<Category>

    suspend fun games(): List<InPersonGame>

    suspend fun game(id: String): InPersonGame?

    suspend fun category(id: String): Category?
}
