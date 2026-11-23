package org.neteinstein.gamebox.app.di

import com.russhwolf.settings.Settings
import org.koin.core.module.dsl.factoryOf
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.bind
import org.koin.dsl.module
import org.neteinstein.gamebox.app.AppViewModel
import org.neteinstein.gamebox.app.data.DeviceLanguageProvider
import org.neteinstein.gamebox.app.data.PlayCountsProviderImpl
import org.neteinstein.gamebox.app.data.SettingsThemeRepository
import org.neteinstein.gamebox.app.domain.CycleThemeUseCase
import org.neteinstein.gamebox.app.domain.ThemeRepository
import org.neteinstein.gamebox.core.model.LanguageProvider
import org.neteinstein.gamebox.feature.digital.data.DigitalGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.domain.DigitalGameRepository
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGameUseCase
import org.neteinstein.gamebox.feature.digital.domain.GetDigitalGamesUseCase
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

/**
 * The whole dependency graph, for every platform. Register new dependencies here — not in
 * platform code. The platform entry points only call initKoin() (InitKoin.kt).
 */
val appModule =
    module {
        // Platform services
        single<Settings> { Settings() }
        singleOf(::DeviceLanguageProvider) bind LanguageProvider::class

        // App shell
        singleOf(::SettingsThemeRepository) bind ThemeRepository::class
        factoryOf(::CycleThemeUseCase)
        viewModelOf(::AppViewModel)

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

        // Digital
        singleOf(::DigitalGameRepositoryImpl) bind DigitalGameRepository::class
        factoryOf(::GetDigitalGamesUseCase)
        factoryOf(::GetDigitalGameUseCase)
        viewModelOf(::DigitalGamesViewModel)
        viewModelOf(::GamePlayerViewModel)
    }
