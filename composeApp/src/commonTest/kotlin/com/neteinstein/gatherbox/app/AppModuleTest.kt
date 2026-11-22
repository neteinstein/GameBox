package com.neteinstein.gatherbox.app

import com.neteinstein.gatherbox.app.data.PlayCountsProviderImpl
import com.neteinstein.gatherbox.app.di.appModule
import com.neteinstein.gatherbox.core.model.AppLanguage
import com.neteinstein.gatherbox.core.model.Category
import com.neteinstein.gatherbox.core.model.LanguageProvider
import com.neteinstein.gatherbox.feature.digital.data.DigitalGameRepositoryImpl
import com.neteinstein.gatherbox.feature.digital.ui.screens.list.DigitalGamesViewModel
import com.neteinstein.gatherbox.feature.digital.ui.screens.player.GamePlayerViewModel
import com.neteinstein.gatherbox.feature.home.ui.screens.HomeViewModel
import com.neteinstein.gatherbox.feature.inperson.domain.InPersonGameRepository
import com.neteinstein.gatherbox.feature.inperson.ui.screens.detail.GameDetailViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.home.InPersonHomeViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.list.GameListViewModel
import com.russhwolf.settings.MapSettings
import com.russhwolf.settings.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.koin.core.parameter.parametersOf
import org.koin.dsl.koinApplication
import org.koin.dsl.module
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull

@OptIn(ExperimentalCoroutinesApi::class)
class AppModuleTest {
    // Never advanced: the ViewModels' init coroutines (which read bundled resources) don't run.
    @BeforeTest
    fun setUp() = Dispatchers.setMain(StandardTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun everyViewModelResolvesFromTheGraph() {
        val koin =
            koinApplication {
                allowOverride(true)
                modules(
                    appModule,
                    module {
                        single<Settings> { MapSettings() }
                        single<LanguageProvider> { LanguageProvider { AppLanguage.EN } }
                    },
                )
            }.koin
        assertNotNull(koin.get<AppViewModel>())
        assertNotNull(koin.get<HomeViewModel>())
        assertNotNull(koin.get<InPersonHomeViewModel>())
        assertNotNull(koin.get<GameListViewModel> { parametersOf("camp") })
        assertNotNull(koin.get<GameDetailViewModel> { parametersOf("tag") })
        assertNotNull(koin.get<DigitalGamesViewModel>())
        assertNotNull(koin.get<GamePlayerViewModel> { parametersOf("math-clash") })
        koin.close()
    }

    @Test
    fun playCountsSumCategoriesAndDigitalGames() =
        runTest {
            val inPerson =
                object : InPersonGameRepository {
                    override suspend fun categories() = listOf(Category("a", "", "", "", "", 129), Category("b", "", "", "", "", 236))

                    override suspend fun games() = emptyList<com.neteinstein.gatherbox.core.model.InPersonGame>()

                    override suspend fun game(id: String) = null

                    override suspend fun category(id: String) = null
                }
            val provider = PlayCountsProviderImpl(inPerson, DigitalGameRepositoryImpl { AppLanguage.EN })
            assertEquals(365, provider.inPersonCount())
            assertEquals(4, provider.digitalCount())
        }
}
