package com.neteinstein.gatherbox.app

import androidx.compose.ui.window.ComposeUIViewController
import platform.UIKit.UIViewController

/** Called from iosApp/iosApp/ContentView.swift as MainViewControllerKt.MainViewController(). */
@Suppress("ktlint:standard:function-naming", "FunctionName")
fun MainViewController(): UIViewController = ComposeUIViewController { App() }
