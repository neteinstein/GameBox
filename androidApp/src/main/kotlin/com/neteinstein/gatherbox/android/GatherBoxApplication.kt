package com.neteinstein.gatherbox.android

import android.app.Application
import com.neteinstein.gatherbox.app.di.initKoin
import org.koin.android.ext.koin.androidContext

class GatherBoxApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        initKoin { androidContext(this@GatherBoxApplication) }
    }
}
