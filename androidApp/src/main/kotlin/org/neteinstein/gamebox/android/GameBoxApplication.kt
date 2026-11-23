package org.neteinstein.gamebox.android

import android.app.Application
import org.koin.android.ext.koin.androidContext
import org.neteinstein.gamebox.app.di.initKoin

class GameBoxApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        initKoin { androidContext(this@GameBoxApplication) }
    }
}
