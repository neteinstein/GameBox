package com.neteinstein.gatherbox.app

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.compose.rememberNavController
import coil3.ImageLoader
import coil3.compose.setSingletonImageLoaderFactory
import coil3.network.ktor3.KtorNetworkFetcherFactory
import coil3.request.crossfade
import com.neteinstein.gatherbox.app.ui.navigation.AppNavHost
import com.neteinstein.gatherbox.core.designsystem.theme.GatherBoxTheme
import com.neteinstein.gatherbox.core.designsystem.theme.isDark
import org.koin.compose.viewmodel.koinViewModel

/**
 * The whole app, shared by Android, iOS and web. Koin must already be started (initKoin()).
 *
 * @param onNavHostReady lets a platform hook into navigation (the web binds it to browser history).
 */
@Composable
fun App(
    modifier: Modifier = Modifier,
    onNavHostReady: suspend (NavHostController) -> Unit = {},
    viewModel: AppViewModel = koinViewModel(),
) {
    setSingletonImageLoaderFactory { context ->
        ImageLoader
            .Builder(context)
            .components { add(KtorNetworkFetcherFactory()) }
            .crossfade(true)
            .build()
    }
    val themeMode by viewModel.themeMode.collectAsStateWithLifecycle()
    val navController = rememberNavController()
    val onReady by rememberUpdatedState(onNavHostReady)
    LaunchedEffect(navController) { onReady(navController) }
    GatherBoxTheme(darkTheme = themeMode.isDark()) {
        AppNavHost(
            navController = navController,
            themeMode = themeMode,
            onToggleTheme = viewModel::onToggleTheme,
            modifier = modifier,
        )
    }
}
