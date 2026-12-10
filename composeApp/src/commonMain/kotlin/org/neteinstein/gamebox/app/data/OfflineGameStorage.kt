package org.neteinstein.gamebox.app.data

import org.koin.core.scope.Scope
import org.neteinstein.gamebox.feature.digital.data.OfflineGameStorage

/**
 * Where this platform keeps the games' downloaded copies, or null where it keeps none (web: the
 * copies are published with the site and its service worker keeps them).
 */
internal expect fun Scope.offlineGameStorage(): OfflineGameStorage?
