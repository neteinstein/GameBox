package org.neteinstein.gamebox.core.webview

/**
 * A copy of a game kept on the device, which [GameWebView] opens when the live site can't load
 * (offline, or the site is down).
 *
 * - Android answers the game's own address from the copy, so the game keeps its saved progress.
 * - iOS serves the copy from the app, at `gamebox-game://<id>/`.
 * - The web build frames [webIndexUrl]: the copy published with the app's own site, which its
 *   service worker keeps for offline use.
 *
 * @param id names the copy (the iOS address).
 * @param webIndexUrl the web build's address of the copy's index.html.
 * @param read returns a file of the copy by its path from the game's root ("index.html",
 *   "assets/app.js"), or null when the copy has no such file.
 */
class LocalGameCopy(
    val id: String,
    val webIndexUrl: String?,
    val read: suspend (path: String) -> ByteArray?,
)

private val SAFE_PATH = Regex("^[A-Za-z0-9._~@+-]+(/[A-Za-z0-9._~@+-]+)*$")

/**
 * True for a path a game copy may hold: relative, made of plain file-name characters, with no
 * "." or ".." segment. The same rule as scripts/bundle_games.py and docs/offline-games.md.
 */
fun isSafeCopyPath(path: String): Boolean = SAFE_PATH.matches(path) && path.split('/').none { it == "." || it == ".." }

/**
 * The file of the copy that answers a request for [requestUrl], for the game played at [gameUrl]
 * (its folder: "https://mindera.github.io/Halloween-Minder/"), or null when the request is for
 * another site or folder, or names no file a copy could hold. A folder means its index.html; the
 * query and fragment are ignored (games add "?v=" to bust caches).
 */
internal fun localCopyPath(
    gameUrl: String,
    requestUrl: String,
): String? {
    val game = addressOf(gameUrl) ?: return null
    val request = addressOf(requestUrl) ?: return null
    if (request.origin != game.origin) return null
    val folder = game.path.substring(0, game.path.lastIndexOf('/') + 1)
    // "https://host" asks for "https://host/".
    val requestPath = if (request.path.isEmpty()) "/" else request.path
    if (!requestPath.startsWith(folder)) return null
    val relative = percentDecode(requestPath.removePrefix(folder)) ?: return null
    val path = if (relative.isEmpty() || relative.endsWith('/')) relative + "index.html" else relative
    return path.takeIf(::isSafeCopyPath)
}

/** The MIME type and, for text, its charset, by file extension. */
internal fun contentTypeOf(path: String): ContentType {
    val type =
        when (path.substringAfterLast('/').substringAfterLast('.', "").lowercase()) {
            "html", "htm" -> "text/html"
            "js", "mjs" -> "text/javascript"
            "css" -> "text/css"
            "json" -> "application/json"
            "webmanifest" -> "application/manifest+json"
            "txt" -> "text/plain"
            "xml" -> "application/xml"
            "svg" -> "image/svg+xml"
            "png" -> "image/png"
            "jpg", "jpeg" -> "image/jpeg"
            "gif" -> "image/gif"
            "webp" -> "image/webp"
            "avif" -> "image/avif"
            "ico" -> "image/x-icon"
            "woff2" -> "font/woff2"
            "woff" -> "font/woff"
            "ttf" -> "font/ttf"
            "otf" -> "font/otf"
            "mp3" -> "audio/mpeg"
            "ogg", "oga" -> "audio/ogg"
            "wav" -> "audio/wav"
            "m4a" -> "audio/mp4"
            "mp4" -> "video/mp4"
            "webm" -> "video/webm"
            "wasm" -> "application/wasm"
            else -> "application/octet-stream"
        }
    val text = type.startsWith("text/") || type in TEXT_TYPES
    return ContentType(type, if (text) "utf-8" else null)
}

private val TEXT_TYPES = setOf("application/json", "application/manifest+json", "application/xml", "image/svg+xml")

internal data class ContentType(
    val mimeType: String,
    val charset: String?,
) {
    /** The Content-Type header value. */
    override fun toString(): String = if (charset == null) mimeType else "$mimeType; charset=$charset"
}

private class Address(
    /** Scheme and host (and port), lower-cased: "https://mathclash.pedrovicente.pt". */
    val origin: String,
    /** The path, case kept, without query or fragment: "/assets/app.js"; "" for none. */
    val path: String,
)

private fun addressOf(url: String): Address? {
    val clean = url.substringBefore('#').substringBefore('?')
    val schemeEnd = clean.indexOf("://")
    if (schemeEnd <= 0) return null
    val pathStart = clean.indexOf('/', schemeEnd + 3).let { if (it < 0) clean.length else it }
    if (pathStart == schemeEnd + 3) return null
    return Address(clean.substring(0, pathStart).lowercase(), clean.substring(pathStart))
}

/** Decodes %XX escapes as UTF-8; null when an escape is malformed. */
private fun percentDecode(text: String): String? {
    if ('%' !in text) return text
    val bytes = ArrayList<Byte>(text.length)
    var i = 0
    while (i < text.length) {
        val c = text[i]
        if (c == '%') {
            if (i + 2 >= text.length) return null
            val byte = text.substring(i + 1, i + 3).toIntOrNull(16) ?: return null
            bytes += byte.toByte()
            i += 3
        } else {
            c.toString().encodeToByteArray().forEach { bytes += it }
            i++
        }
    }
    return bytes.toByteArray().decodeToString()
}
