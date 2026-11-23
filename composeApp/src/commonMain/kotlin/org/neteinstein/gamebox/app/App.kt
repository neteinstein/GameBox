package org.neteinstein.gamebox.app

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
import org.koin.compose.viewmodel.koinViewModel
import org.neteinstein.gamebox.app.ui.navigation.AppNavHost
import org.neteinstein.gamebox.core.designsystem.locale.ProvideAppLanguage
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.designsystem.theme.isDark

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
    val language by viewModel.language.collectAsStateWithLifecycle()
    val navController = rememberNavController()
    val onReady by rememberUpdatedState(onNavHostReady)
    LaunchedEffect(navController) { onReady(navController) }
    ProvideAppLanguage(language?.tag) {
        GameBoxTheme(darkTheme = themeMode.isDark()) {
            AppNavHost(navController = navController, modifier = modifier)
        }
    }
}
