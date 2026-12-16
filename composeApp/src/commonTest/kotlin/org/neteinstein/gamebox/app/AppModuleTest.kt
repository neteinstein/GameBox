package org.neteinstein.gamebox.app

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
import org.neteinstein.gamebox.app.data.PlayCountsProviderImpl
import org.neteinstein.gamebox.app.di.appModule
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.Category
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.SettingsDigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.ui.screens.list.DigitalGamesViewModel
import org.neteinstein.gamebox.feature.digital.ui.screens.player.GamePlayerViewModel
import org.neteinstein.gamebox.feature.home.ui.screens.HomeViewModel
import org.neteinstein.gamebox.feature.inperson.domain.InPersonGameRepository
import org.neteinstein.gamebox.feature.inperson.ui.screens.detail.GameDetailViewModel
import org.neteinstein.gamebox.feature.inperson.ui.screens.home.InPersonHomeViewModel
import org.neteinstein.gamebox.feature.inperson.ui.screens.list.GameListViewModel
import org.neteinstein.gamebox.feature.settings.ui.screens.SettingsViewModel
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
        assertNotNull(koin.get<SettingsViewModel>())
        koin.close()
    }

    @Test
    fun playCountsSumCategoriesAndDigitalGames() =
        runTest {
            val inPerson =
                object : InPersonGameRepository {
                    override suspend fun categories() = listOf(Category("a", "", "", "", "", 129), Category("b", "", "", "", "", 197))

                    override suspend fun games() = emptyList<org.neteinstein.gamebox.core.model.InPersonGame>()

                    override suspend fun game(id: String) = null

                    override suspend fun category(id: String) = null
                }
            val provider =
                PlayCountsProviderImpl(
                    inPerson,
                    DigitalGameRepositoryImpl(
                        { AppLanguage.EN },
                        { error("offline") },
                        SettingsDigitalCatalogCache(MapSettings()),
                    ),
                )
            assertEquals(326, provider.inPersonCount())
            assertEquals(5, provider.digitalCount())
        }
}
