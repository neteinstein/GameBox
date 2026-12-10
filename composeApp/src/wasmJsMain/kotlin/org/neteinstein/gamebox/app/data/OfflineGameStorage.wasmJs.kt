package org.neteinstein.gamebox.app.data

import org.koin.core.scope.Scope
import org.neteinstein.gamebox.feature.digital.data.OfflineGameStorage

/** The web build keeps no downloads: its copies are published with the site (see sw.js). */
internal actual fun Scope.offlineGameStorage(): OfflineGameStorage? = null
