package org.neteinstein.gamebox.web

import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.window.ComposeViewport
import androidx.navigation.ExperimentalBrowserHistoryApi
import androidx.navigation.bindToBrowserNavigation
import kotlinx.browser.document
import org.neteinstein.gamebox.app.App
import org.neteinstein.gamebox.app.di.initKoin

/**
 * The web build: the same shared App() drawn into a canvas, installable as a PWA (index.html +
 * sw.js). Navigation is bound to the browser history so the back button and URL fragments work.
 */
@OptIn(ExperimentalComposeUiApi::class, ExperimentalBrowserHistoryApi::class)
fun main() {
    initKoin()
    ComposeViewport(document.getElementById("app")!!) {
        App(onNavHostReady = { it.bindToBrowserNavigation() })
        HideSplashAfterFirstFrame()
    }
}
