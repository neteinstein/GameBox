package com.neteinstein.gatherbox.feature.inperson.domain

import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.InPersonGame

/** The in-person catalog in the device language. */
interface InPersonGameRepository {
    suspend fun categories(): List<Category>

    suspend fun games(): List<InPersonGame>

    suspend fun game(id: String): InPersonGame?

    suspend fun category(id: String): Category?
}
