package com.neteinstein.gatherbox.core.model

import kotlin.test.Test
import kotlin.test.assertEquals

class AppLanguageTest {
    @Test
    fun resolvesPrimaryLanguageSubtag() {
        assertEquals(AppLanguage.PT, AppLanguage.fromTag("pt-BR"))
        assertEquals(AppLanguage.PT, AppLanguage.fromTag("PT_pt"))
        assertEquals(AppLanguage.EN, AppLanguage.fromTag("en-GB"))
    }

    @Test
    fun unknownOrMissingFallsBackToEnglish() {
        assertEquals(AppLanguage.EN, AppLanguage.fromTag("fr"))
        assertEquals(AppLanguage.EN, AppLanguage.fromTag(null))
    }
}
