package com.neteinstein.gatherbox.core.model

import kotlin.test.Test
import kotlin.test.assertEquals

class SearchTest {
    @Test
    fun stripsPortugueseDiacriticsAndCase() {
        assertEquals("jogo do balao", "Jogo do BALÃO".normalizedForSearch())
        assertEquals("acucar e cafe", "Açúcar e Café".normalizedForSearch())
    }

    @Test
    fun collapsesPunctuationToSingleSpaces() {
        assertEquals("ping pong in the cups", "Ping-Pong  in the (cups)!".normalizedForSearch())
    }

    @Test
    fun emptyAndPunctuationOnlyBecomeEmpty() {
        assertEquals("", "".normalizedForSearch())
        assertEquals("", " - !".normalizedForSearch())
    }
}
