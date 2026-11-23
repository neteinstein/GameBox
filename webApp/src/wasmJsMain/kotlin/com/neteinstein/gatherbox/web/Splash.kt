package com.neteinstein.gatherbox.web

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.withFrameNanos
import kotlinx.browser.document

/** index.html shows #splash until Compose has drawn; fade it out after the first frame. */
@Composable
internal fun HideSplashAfterFirstFrame() {
    LaunchedEffect(Unit) {
        withFrameNanos { }
        withFrameNanos { }
        document.getElementById("splash")?.classList?.add("hide")
    }
}
