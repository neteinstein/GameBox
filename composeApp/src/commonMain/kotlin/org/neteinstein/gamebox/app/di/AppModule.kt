package org.neteinstein.gamebox.app.di

import com.russhwolf.settings.Settings
import io.ktor.client.HttpClient
import io.ktor.client.plugins.HttpTimeout
import org.koin.core.module.dsl.factoryOf
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.bind
import org.koin.dsl.module
import org.neteinstein.gamebox.app.AppViewModel
import org.neteinstein.gamebox.app.data.AppLanguageProvider
import org.neteinstein.gamebox.app.data.OfflineGamesProviderImpl
import org.neteinstein.gamebox.app.data.PlayCountsProviderImpl
import org.neteinstein.gamebox.app.data.offlineGameStorage
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.digital.data.DigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.data.DigitalCatalogFetcher
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.KtorDigitalCatalogFetcher
import org.neteinstein.gamebox.feature.digital.data.OfflineGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.SettingsDigitalCatalogCache
import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGameUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetLocalGameCopyUseCase
import org.neteinstein.gamebox.feature.digital.domain.KeepOfflineGamesFreshUseCase
import org.neteinstein.gamebox.feature.digital.domain.OfflineGameRepository
import org.neteinstein.gamebox.feature.digital.domain.RefreshDigitalGamesUseCase
import org.neteinstein.gamebox.feature.digital.ui.screens.list.DigitalGamesViewModel
import org.neteinstein.gamebox.feature.digital.ui.screens.player.GamePlayerViewModel
import org.neteinstein.gamebox.feature.home.domain.GetPlayCountsUseCase
import org.neteinstein.gamebox.feature.home.domain.PlayCountsProvider
import org.neteinstein.gamebox.feature.home.ui.screens.HomeViewModel
import org.neteinstein.gamebox.feature.inperson.data.BundledGameCatalogDataSource
import org.neteinstein.gamebox.feature.inperson.data.GameCatalogDataSource
import org.neteinstein.gamebox.feature.inperson.data.InPersonGameRepositoryImpl
import org.neteinstein.gamebox.feature.inperson.domain.InPersonGameRepository
import org.neteinstein.gamebox.feature.inperson.domain.usecase.FilterGamesUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.GetCategoriesUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.GetCategoryUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.GetGameUseCase
import org.neteinstein.gamebox.feature.inperson.domain.usecase.PickRandomGameUseCase
import org.neteinstein.gamebox.feature.inperson.ui.screens.detail.GameDetailViewModel
import org.neteinstein.gamebox.feature.inperson.ui.screens.home.InPersonHomeViewModel
import org.neteinstein.gamebox.feature.inperson.ui.screens.list.GameListViewModel
import org.neteinstein.gamebox.feature.settings.data.SettingsLanguageRepository
import org.neteinstein.gamebox.feature.settings.data.SettingsThemeRepository
import org.neteinstein.gamebox.feature.settings.domain.GetOfflineGamesUseCase
import org.neteinstein.gamebox.feature.settings.domain.LanguageRepository
import org.neteinstein.gamebox.feature.settings.domain.OfflineGamesProvider
import org.neteinstein.gamebox.feature.settings.domain.ThemeRepository
import org.neteinstein.gamebox.feature.settings.ui.screens.SettingsViewModel

/**
 * The whole dependency graph, for every platform. Register new dependencies here — not in
 * platform code. The platform entry points only call initKoin() (InitKoin.kt).
 */
val appModule =
    module {
        // Platform services
        single<Settings> { Settings() }
        single<LanguageProvider> { AppLanguageProvider(get()) }
        // The engine is the platform's (composeApp's OkHttp, Darwin or JS dependency). Only the request
        // timeout: every engine supports it.
        single<HttpClient> { HttpClient { install(HttpTimeout) { requestTimeoutMillis = 30_000 } } }

        // App shell
        viewModelOf(::AppViewModel)

        // Settings
        singleOf(::SettingsThemeRepository) bind ThemeRepository::class
        singleOf(::SettingsLanguageRepository) bind LanguageRepository::class
        singleOf(::OfflineGamesProviderImpl) bind OfflineGamesProvider::class
        factoryOf(::GetOfflineGamesUseCase)
        viewModelOf(::SettingsViewModel)

        // Home
        singleOf(::PlayCountsProviderImpl) bind PlayCountsProvider::class
        factoryOf(::GetPlayCountsUseCase)
        viewModelOf(::HomeViewModel)

        // In person
        single<GameCatalogDataSource> { BundledGameCatalogDataSource() }
        single<InPersonGameRepository> { InPersonGameRepositoryImpl(get(), get()) }
        factoryOf(::GetCategoriesUseCase)
        factoryOf(::GetCategoryUseCase)
        factoryOf(::FilterGamesUseCase)
        factoryOf(::GetGameUseCase)
        factory { PickRandomGameUseCase(get()) }
        viewModelOf(::InPersonHomeViewModel)
        viewModelOf(::GameListViewModel)
        viewModelOf(::GameDetailViewModel)

        // Digital: the list from pedrovicente.pt's feed, cached, with the bundled list as fallback.
        single<DigitalCatalogFetcher> { KtorDigitalCatalogFetcher(get()) }
        single<DigitalCatalogCache> { SettingsDigitalCatalogCache(get()) }
        singleOf(::DigitalGameRepositoryImpl) bind DigitalGameRepository::class
        factoryOf(::GetDigitalGamesUseCase)
        factoryOf(::RefreshDigitalGamesUseCase)
        factoryOf(::GetDigitalGameUseCase)
        // Offline copies: storage is resolved on first use (Android needs the context by then).
        single<OfflineGameRepository> { OfflineGameRepositoryImpl(lazy { offlineGameStorage() }, get()) }
        factoryOf(::GetLocalGameCopyUseCase)
        // A single: it remembers when it last reached the games' sites.
        single { KeepOfflineGamesFreshUseCase(get(), get()) }
        viewModelOf(::DigitalGamesViewModel)
        viewModelOf(::GamePlayerViewModel)
    }
