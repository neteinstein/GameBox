package org.neteinstein.gamebox.app.data

import okio.FileSystem
import okio.Path.Companion.toPath
import org.koin.core.scope.Scope
import org.neteinstein.gamebox.feature.digital.data.OfflineGameStorage
import platform.Foundation.NSCachesDirectory
import platform.Foundation.NSSearchPathForDirectoriesInDomains
import platform.Foundation.NSUserDomainMask

/** Caches: not backed up. If iOS clears it to free space, the games fall back to the copies in the app. */
internal actual fun Scope.offlineGameStorage(): OfflineGameStorage? {
    val caches = NSSearchPathForDirectoriesInDomains(NSCachesDirectory, NSUserDomainMask, true).firstOrNull() as? String ?: return null
    return OfflineGameStorage(FileSystem.SYSTEM, caches.toPath() / "offline-games")
}
