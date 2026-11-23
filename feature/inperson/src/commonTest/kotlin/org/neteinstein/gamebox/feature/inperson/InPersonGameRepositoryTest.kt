package org.neteinstein.gamebox.feature.inperson

import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.runTest
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.feature.inperson.data.InPersonGameRepositoryImpl
import kotlin.test.Test
import kotlin.test.assertEquals

class InPersonGameRepositoryTest {
    @Test
    fun loadsOncePerLanguageAndCaches() =
        runTest {
            val source = FakeCatalogDataSource()
            val repo = InPersonGameRepositoryImpl(source, { AppLanguage.EN }, StandardTestDispatcher(testScheduler))
            repo.categories()
            repo.games()
            repo.game("sweater")
            assertEquals(listOf(AppLanguage.EN), source.loads)
        }

    @Test
    fun reloadsWhenTheDeviceLanguageChanges() =
        runTest {
            val source = FakeCatalogDataSource()
            var language = AppLanguage.EN
            val repo = InPersonGameRepositoryImpl(source, { language }, StandardTestDispatcher(testScheduler))
            assertEquals("Family", repo.category("christmas-and-family")?.shortTitle)
            language = AppLanguage.PT
            assertEquals("Família", repo.category("christmas-and-family")?.shortTitle)
            assertEquals(listOf(AppLanguage.EN, AppLanguage.PT), source.loads)
        }
}
