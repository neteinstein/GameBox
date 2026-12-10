package org.neteinstein.gamebox.feature.digital.data

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.neteinstein.gamebox.core.webview.isSafeCopyPath

/** The file every copy of a game carries, and every game publishes next to its index.html. */
internal const val MANIFEST = "offline.json"

private const val MAX_FILES = 500
private const val MAX_FILE_BYTES = 20L * 1024 * 1024
private const val MAX_TOTAL_BYTES = 50L * 1024 * 1024
private val SHA256_HEX = Regex("^[0-9a-f]{64}$")

/**
 * A game's offline.json: every file of one version of the game, with its size and SHA-256
 * (format: docs/offline-games.md). [version] changes whenever any file does. [label] is the
 * version people know ("1.4.0 (a1b2c3d)") and [updated] when it was published (ISO-8601); both
 * are optional and only shown in Settings.
 */
@Serializable
internal data class OfflineManifest(
    val version: String,
    val files: List<OfflineFile>,
    val label: String? = null,
    val updated: String? = null,
)

@Serializable
internal data class OfflineFile(
    val path: String,
    val size: Long,
    val sha256: String,
)

private val json = Json { ignoreUnknownKeys = true }

/** Parses and checks a manifest; null when it's malformed or names a file a copy can't hold. */
internal fun parseManifest(bytes: ByteArray?): OfflineManifest? {
    if (bytes == null) return null
    val manifest =
        try {
            json.decodeFromString(OfflineManifest.serializer(), bytes.decodeToString())
        } catch (e: IllegalArgumentException) {
            // SerializationException is an IllegalArgumentException.
            return null
        }
    return manifest.takeIf { it.isValid() }
}

private fun OfflineManifest.isValid(): Boolean {
    if (version.isBlank() || version.length > 200) return false
    if ((label?.length ?: 0) > 100 || (updated?.length ?: 0) > 40) return false
    if (files.isEmpty() || files.size > MAX_FILES) return false
    if (files.none { it.path == "index.html" }) return false
    if (files.map { it.path }.toSet().size != files.size) return false
    if (files.sumOf { it.size } > MAX_TOTAL_BYTES) return false
    return files.all {
        isSafeCopyPath(it.path) &&
            it.path.substringAfterLast('/') != MANIFEST &&
            it.size in 0..MAX_FILE_BYTES &&
            SHA256_HEX.matches(it.sha256)
    }
}
