package com.neteinstein.gatherbox.app.di

import org.koin.core.KoinApplication
import org.koin.core.context.startKoin
import org.koin.dsl.KoinAppDeclaration

/**
 * Starts Koin with [appModule]. Called once per process by each entry point: iOS's iOSApp.init()
 * and the web main() use this overload. Kotlin/Native's Objective-C exporter renames top-level
 * functions that start with "init", so Swift calls it as `InitKoinKt.doInitKoin()`.
 */
fun initKoin(): KoinApplication = initKoin {}

/** Android's GatherBoxApplication passes its context here (`androidContext(...)`). */
fun initKoin(config: KoinAppDeclaration): KoinApplication =
    startKoin {
        config()
        modules(appModule)
    }
