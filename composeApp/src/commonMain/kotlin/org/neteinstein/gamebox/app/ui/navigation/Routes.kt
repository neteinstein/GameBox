package org.neteinstein.gamebox.app.ui.navigation

import kotlinx.serialization.Serializable

@Serializable
data object HomeRoute

@Serializable
data object SettingsRoute

@Serializable
data object InPersonRoute

@Serializable
data class CategoryRoute(
    val id: String,
)

@Serializable
data class InPersonGameRoute(
    val id: String,
)

@Serializable
data object DigitalRoute

@Serializable
data class PlayerRoute(
    val id: String,
)
