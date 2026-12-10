package org.neteinstein.gamebox.core.webview

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class LocalGameCopyTest {
    private val site = "https://mathclash.pedrovicente.pt/"
    private val folder = "https://mindera.github.io/Halloween-Minder/"

    @Test
    fun theSiteRootIsItsIndexPage() {
        assertEquals("index.html", localCopyPath(site, "https://mathclash.pedrovicente.pt/"))
        assertEquals("index.html", localCopyPath(site, "https://mathclash.pedrovicente.pt"))
        assertEquals("index.html", localCopyPath(site, "https://MathClash.PedroVicente.pt/?utm=x#top"))
        assertEquals("index.html", localCopyPath(folder, "https://mindera.github.io/Halloween-Minder/"))
    }

    @Test
    fun filesKeepTheirPathFromTheGameFolder() {
        assertEquals("assets/index-mQtcGO3_.js", localCopyPath(site, "https://mathclash.pedrovicente.pt/assets/index-mQtcGO3_.js"))
        assertEquals("js/game.js", localCopyPath(site, "https://mathclash.pedrovicente.pt/js/game.js?v=1a2b3c4d"))
        assertEquals("minders/boo.png", localCopyPath(folder, "https://mindera.github.io/Halloween-Minder/minders/boo.png"))
        assertEquals("icons/index.html", localCopyPath(site, "https://mathclash.pedrovicente.pt/icons/"))
        assertEquals("fonts/x@2.woff2", localCopyPath(site, "https://mathclash.pedrovicente.pt/fonts/x%402.woff2"))
    }

    @Test
    fun otherSitesAndFoldersAreNotTheCopys() {
        assertNull(localCopyPath(site, "https://pensatempo.pedrovicente.pt/index.html"))
        assertNull(localCopyPath(site, "http://mathclash.pedrovicente.pt/index.html"), "another scheme is another site")
        assertNull(localCopyPath(site, "https://fonts.googleapis.com/css2"))
        assertNull(localCopyPath(folder, "https://mindera.github.io/Other/index.html"))
        assertNull(localCopyPath(folder, "https://mindera.github.io/halloween-minder/index.html"), "paths are case-sensitive")
        assertNull(localCopyPath(site, "data:text/plain,hi"))
    }

    @Test
    fun unsafePathsAreRefused() {
        assertNull(localCopyPath(site, "https://mathclash.pedrovicente.pt/../secret"))
        assertNull(localCopyPath(site, "https://mathclash.pedrovicente.pt/a/%2e%2e/b"))
        assertNull(localCopyPath(site, "https://mathclash.pedrovicente.pt/a//b.js"))
        assertNull(localCopyPath(site, "https://mathclash.pedrovicente.pt/bad%zz.js"))
        assertNull(localCopyPath(site, "https://mathclash.pedrovicente.pt/a%20b.png"), "spaces aren't file-name characters a copy holds")
    }

    @Test
    fun theCustomSchemeOfIosMapsTheSameWay() {
        assertEquals("index.html", localCopyPath("gamebox-game://math-clash/", "gamebox-game://math-clash/index.html"))
        assertEquals("assets/a.css", localCopyPath("gamebox-game://math-clash/", "gamebox-game://math-clash/assets/a.css"))
        assertNull(localCopyPath("gamebox-game://math-clash/", "gamebox-game://pensatempo/index.html"))
    }

    @Test
    fun safeCopyPaths() {
        assertTrue(isSafeCopyPath("index.html"))
        assertTrue(isSafeCopyPath("assets/fredoka-latin-ext-700-normal--a2O67AJ.woff2"))
        assertTrue(isSafeCopyPath("assets/pt-BR-D1MnL0sB.js"))
        assertFalse(isSafeCopyPath(""))
        assertFalse(isSafeCopyPath("/index.html"))
        assertFalse(isSafeCopyPath("assets/"))
        assertFalse(isSafeCopyPath("../index.html"))
        assertFalse(isSafeCopyPath("./index.html"))
        assertFalse(isSafeCopyPath("a\\b"))
        assertFalse(isSafeCopyPath("a:b"))
    }

    @Test
    fun contentTypesByExtension() {
        assertEquals("text/html; charset=utf-8", contentTypeOf("index.html").toString())
        assertEquals("text/javascript; charset=utf-8", contentTypeOf("assets/app.js").toString())
        assertEquals("text/css; charset=utf-8", contentTypeOf("a.CSS").toString())
        assertEquals("application/manifest+json; charset=utf-8", contentTypeOf("manifest.webmanifest").toString())
        assertEquals("image/svg+xml; charset=utf-8", contentTypeOf("icon.svg").toString())
        assertEquals("font/woff2", contentTypeOf("f.woff2").toString())
        assertEquals("image/png", contentTypeOf("icons/icon-192.png").mimeType)
        assertNull(contentTypeOf("icons/icon-192.png").charset)
        assertEquals("application/octet-stream", contentTypeOf("README").mimeType)
    }
}
