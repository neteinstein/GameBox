package org.neteinstein.gamebox.app.data

import okio.FileSystem
import okio.Path.Companion.toOkioPath
import org.koin.android.ext.koin.androidContext
import org.koin.core.scope.Scope
import org.neteinstein.gamebox.feature.digital.data.OfflineGameStorage

/** The no-backup files folder: kept until uninstall, never backed up (the copies can be downloaded again). */
internal actual fun Scope.offlineGameStorage(): OfflineGameStorage? =
    OfflineGameStorage(FileSystem.SYSTEM, androidContext().noBackupFilesDir.toOkioPath() / "offline-games")
