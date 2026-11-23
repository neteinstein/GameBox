package com.neteinstein.gatherbox.app.di

import com.neteinstein.gatherbox.app.AppViewModel
import com.neteinstein.gatherbox.app.data.DeviceLanguageProvider
import com.neteinstein.gatherbox.app.data.PlayCountsProviderImpl
import com.neteinstein.gatherbox.app.data.SettingsThemeRepository
import com.neteinstein.gatherbox.app.domain.CycleThemeUseCase
import com.neteinstein.gatherbox.app.domain.ThemeRepository
import com.neteinstein.gatherbox.core.model.LanguageProvider
import com.neteinstein.gatherbox.feature.digital.data.DigitalGameRepositoryImpl
import com.neteinstein.gatherbox.feature.digital.domain.DigitalGameRepository
import com.neteinstein.gatherbox.feature.digital.domain.GetDigitalGameUseCase
import com.neteinstein.gatherbox.feature.digital.domain.GetDigitalGamesUseCase
import com.neteinstein.gatherbox.feature.digital.ui.screens.list.DigitalGamesViewModel
import com.neteinstein.gatherbox.feature.digital.ui.screens.player.GamePlayerViewModel
import com.neteinstein.gatherbox.feature.home.domain.GetPlayCountsUseCase
import com.neteinstein.gatherbox.feature.home.domain.PlayCountsProvider
import com.neteinstein.gatherbox.feature.home.ui.screens.HomeViewModel
import com.neteinstein.gatherbox.feature.inperson.data.BundledGameCatalogDataSource
import com.neteinstein.gatherbox.feature.inperson.data.GameCatalogDataSource
import com.neteinstein.gatherbox.feature.inperson.data.InPersonGameRepositoryImpl
import com.neteinstein.gatherbox.feature.inperson.domain.InPersonGameRepository
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.FilterGamesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoriesUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetCategoryUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.GetGameUseCase
import com.neteinstein.gatherbox.feature.inperson.domain.usecase.PickRandomGameUseCase
import com.neteinstein.gatherbox.feature.inperson.ui.screens.detail.GameDetailViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.home.InPersonHomeViewModel
import com.neteinstein.gatherbox.feature.inperson.ui.screens.list.GameListViewModel
import com.russhwolf.settings.Settings
import org.koin.core.module.dsl.factoryOf
import org.koin.core.module.dsl.singleOf
import org.koin.core.module.dsl.viewModelOf
import org.koin.dsl.bind
import org.koin.dsl.module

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
