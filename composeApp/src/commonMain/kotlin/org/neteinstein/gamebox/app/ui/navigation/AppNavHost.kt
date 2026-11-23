package org.neteinstein.gamebox.app.ui.navigation

import androidx.compose.animation.AnimatedContentScope
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.navigation.NavBackStackEntry
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.toRoute
import org.neteinstein.gamebox.core.designsystem.motion.LocalNavAnimatedVisibilityScope
import org.neteinstein.gamebox.core.designsystem.motion.LocalSharedTransitionScope
import org.neteinstein.gamebox.core.designsystem.motion.Motion
import org.neteinstein.gamebox.feature.digital.ui.screens.list.DigitalGamesScreen
import org.neteinstein.gamebox.feature.digital.ui.screens.player.GamePlayerScreen
import org.neteinstein.gamebox.feature.home.ui.screens.HomeScreen
import org.neteinstein.gamebox.feature.inperson.ui.screens.detail.GameDetailScreen
import org.neteinstein.gamebox.feature.inperson.ui.screens.home.InPersonHomeScreen
import org.neteinstein.gamebox.feature.inperson.ui.screens.list.GameListScreen
import org.neteinstein.gamebox.feature.settings.ui.screens.SettingsScreen

private typealias Enter = AnimatedContentTransitionScope<NavBackStackEntry>.() -> EnterTransition
private typealias Exit = AnimatedContentTransitionScope<NavBackStackEntry>.() -> ExitTransition

private val enter: Enter = { slideInHorizontally(Motion.slide) { it / 4 } + fadeIn(tween(220)) }
private val exit: Exit = { slideOutHorizontally(Motion.slide) { -it / 8 } + fadeOut(tween(180)) }
private val popEnter: Enter = { slideInHorizontally(Motion.slide) { -it / 8 } + fadeIn(tween(220)) }
private val popExit: Exit = { slideOutHorizontally(Motion.slide) { it / 4 } + fadeOut(tween(180)) }

/** The player zooms up from its card instead of sliding. */
private val zoomIn: Enter = { scaleIn(tween(320), initialScale = 0.9f) + fadeIn(tween(240)) }
private val zoomOut: Exit = { scaleOut(tween(240), targetScale = 0.94f) + fadeOut(tween(200)) }

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun AppNavHost(
    navController: NavHostController,
    modifier: Modifier = Modifier,
) {
    SharedTransitionLayout(modifier) {
        CompositionLocalProvider(LocalSharedTransitionScope provides this) {
            NavHost(
                navController = navController,
                startDestination = HomeRoute,
                enterTransition = enter,
                exitTransition = exit,
                popEnterTransition = popEnter,
                popExitTransition = popExit,
            ) {
                composable<HomeRoute> {
                    Scoped {
                        HomeScreen(
                            onOpenSettings = { navController.navigate(SettingsRoute) },
                            onOpenInPerson = { navController.navigate(InPersonRoute) },
                            onOpenDigital = { navController.navigate(DigitalRoute) },
                        )
                    }
                }
                composable<SettingsRoute> {
                    Scoped { SettingsScreen(onBack = navController::popBackStack) }
                }
                composable<InPersonRoute> {
                    Scoped {
                        InPersonHomeScreen(
                            onBack = navController::popBackStack,
                            onOpenCategory = { navController.navigate(CategoryRoute(it)) },
                            onOpenGame = { navController.navigate(InPersonGameRoute(it)) },
                        )
                    }
                }
                composable<CategoryRoute> { entry ->
                    Scoped {
                        GameListScreen(
                            categoryId = entry.toRoute<CategoryRoute>().id,
                            onBack = navController::popBackStack,
                            onOpenGame = { navController.navigate(InPersonGameRoute(it)) },
                        )
                    }
                }
                composable<InPersonGameRoute> { entry ->
                    Scoped {
                        GameDetailScreen(
                            gameId = entry.toRoute<InPersonGameRoute>().id,
                            onBack = navController::popBackStack,
                            // "Another game" replaces the current detail instead of stacking them.
                            onOpenGame = { id ->
                                navController.navigate(InPersonGameRoute(id)) {
                                    popUpTo<InPersonGameRoute> { inclusive = true }
                                }
                            },
                        )
                    }
                }
                composable<DigitalRoute> {
                    Scoped {
                        DigitalGamesScreen(
                            onBack = navController::popBackStack,
                            onPlay = { navController.navigate(PlayerRoute(it)) },
                        )
                    }
                }
                composable<PlayerRoute>(
                    enterTransition = zoomIn,
                    exitTransition = zoomOut,
                    popEnterTransition = zoomIn,
                    popExitTransition = zoomOut,
                ) { entry ->
                    Scoped {
                        GamePlayerScreen(gameId = entry.toRoute<PlayerRoute>().id, onClose = navController::popBackStack)
                    }
                }
            }
        }
    }
}

/** Gives the destination's content access to its AnimatedVisibilityScope for shared elements. */
@Composable
private fun AnimatedContentScope.Scoped(content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalNavAnimatedVisibilityScope provides this, content = content)
}
