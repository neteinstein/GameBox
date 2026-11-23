package com.neteinstein.gatherbox.app.ui.navigation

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
import com.neteinstein.gatherbox.core.designsystem.motion.LocalNavAnimatedVisibilityScope
import com.neteinstein.gatherbox.core.designsystem.motion.LocalSharedTransitionScope
import com.neteinstein.gatherbox.core.designsystem.motion.Motion
import com.neteinstein.gatherbox.core.model.ThemeMode
import com.neteinstein.gatherbox.feature.digital.ui.screens.list.DigitalGamesScreen
import com.neteinstein.gatherbox.feature.digital.ui.screens.player.GamePlayerScreen
import com.neteinstein.gatherbox.feature.home.ui.screens.HomeScreen
import com.neteinstein.gatherbox.feature.inperson.ui.screens.detail.GameDetailScreen
import com.neteinstein.gatherbox.feature.inperson.ui.screens.home.InPersonHomeScreen
import com.neteinstein.gatherbox.feature.inperson.ui.screens.list.GameListScreen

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
    themeMode: ThemeMode,
    onToggleTheme: () -> Unit,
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
                            themeMode = themeMode,
                            onToggleTheme = onToggleTheme,
                            onOpenInPerson = { navController.navigate(InPersonRoute) },
                            onOpenDigital = { navController.navigate(DigitalRoute) },
                        )
                    }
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
