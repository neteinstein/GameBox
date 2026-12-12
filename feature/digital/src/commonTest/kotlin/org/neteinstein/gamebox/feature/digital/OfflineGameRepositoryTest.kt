package org.neteinstein.gamebox.feature.digital

import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.test.runTest
import okio.ByteString.Companion.toByteString
import okio.IOException
import okio.Path.Companion.toPath
import okio.fakefilesystem.FakeFileSystem
import org.neteinstein.gamebox.core.model.DigitalGame
import org.neteinstein.gamebox.core.model.DigitalSection
import org.neteinstein.gamebox.feature.digital.data.BundledGames
import org.neteinstein.gamebox.feature.digital.data.OfflineGameRepositoryImpl
import org.neteinstein.gamebox.feature.digital.data.OfflineGameStorage
import org.neteinstein.gamebox.feature.digital.domain.GameFiles
import org.neteinstein.gamebox.feature.digital.domain.LocalCopyInfo
import org.neteinstein.gamebox.feature.digital.domain.RefreshOutcome
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class OfflineGameRepositoryTest {
    private val fs = FakeFileSystem()
    private val root = "/data/offline-games".toPath()
    private val game =
        DigitalGame("math-clash", "MathClash", "", "https://mathclash.example/", DigitalSection.EDUCATION, 2, 4, "math_clash", 5, 99)

    /** What the game's site serves, by path; offline.json included. */
    private val site = mutableMapOf<String, ByteArray>()
    private val requests = mutableListOf<String>()
    private var online = true

    private val http =
        HttpClient(
            MockEngine { request ->
                val url = request.url.toString()
                requests += url
                if (!online) throw IOException("offline")
                val body = site[url.removePrefix(game.playUrl)]
                if (body == null) respond("", HttpStatusCode.NotFound) else respond(body, HttpStatusCode.OK)
            },
        )

    /** The copy bundled in the app, by path; offline.json included. */
    private val bundledFiles = mutableMapOf<String, ByteArray>()
    private val bundled = BundledGames { id, path -> if (id == game.id) bundledFiles[path] else null }

    private fun repository(storage: OfflineGameStorage? = OfflineGameStorage(fs, root)) =
        OfflineGameRepositoryImpl(lazyOf(storage), http, bundled, Dispatchers.Unconfined)

    private fun manifest(
        version: String,
        files: Map<String, ByteArray>,
        extra: String = "",
    ): ByteArray {
        val entries =
            files.entries.joinToString(",") { (path, bytes) ->
                """{"path":"$path","size":${bytes.size},"sha256":"${bytes.toByteString().sha256().hex()}"}"""
            }
        return """{"version":"$version","files":[$entries]$extra}""".encodeToByteArray()
    }

    private fun MutableMap<String, ByteArray>.holds(
        version: String,
        files: Map<String, String>,
        extra: String = "",
    ) {
        clear()
        val bytes = files.mapValues { it.value.encodeToByteArray() }
        putAll(bytes)
        put("offline.json", manifest(version, bytes, extra))
    }

    private suspend fun GameFiles.text(path: String) = read(path)?.decodeToString()

    @Test
    fun withoutADownloadTheBundledCopyIsPlayed() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"), ""","label":"1.0.0"""")
            val repo = repository()
            assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
            assertNull(repo.localCopy(game.id).read("missing.js"))
            assertEquals(LocalCopyInfo("1.0.0", null, downloaded = false), repo.copyInfo(game.id))
        }

    @Test
    fun aNewVersionIsDownloadedVerifiedAndPlayed() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "old", "app.js" to "same"))
            val about = ""","label":"1.1.0 (abc1234)","updated":"2026-12-10T18:00:00Z""""
            site.holds("v2", mapOf("index.html" to "new", "app.js" to "same"), about)
            val repo = repository()

            assertEquals(RefreshOutcome.CHECKED, repo.refresh(listOf(game)))

            val copy = repo.localCopy(game.id)
            assertEquals("new", copy.text("index.html"))
            assertEquals("same", copy.text("app.js"))
            assertFalse("https://mathclash.example/app.js" in requests, "an unchanged file is copied, not downloaded")
            assertEquals(LocalCopyInfo("1.1.0 (abc1234)", "2026-12-10", downloaded = true), repo.copyInfo(game.id))
            assertFalse(fs.exists(root / game.id / "staging"))
        }

    @Test
    fun theSameVersionDownloadsNothingMore() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            site.holds("v1", mapOf("index.html" to "bundled"))
            val repo = repository()

            assertEquals(RefreshOutcome.CHECKED, repo.refresh(listOf(game)))

            assertEquals(listOf("https://mathclash.example/offline.json"), requests)
            assertEquals(false, repo.copyInfo(game.id)?.downloaded)
        }

    @Test
    fun aFileThatDoesNotMatchItsHashKeepsThePreviousCopy() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            site.holds("v2", mapOf("index.html" to "new"))
            site["index.html"] = "tampered mid-deploy".encodeToByteArray()
            val repo = repository()

            assertEquals(RefreshOutcome.CHECKED, repo.refresh(listOf(game)))

            assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
            assertFalse(fs.exists(root / game.id / "staging"))
        }

    @Test
    fun offlineTheSitesAreUnreachableAndTheCopyStays() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            online = false
            val repo = repository()

            assertEquals(RefreshOutcome.UNREACHABLE, repo.refresh(listOf(game)))
            assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
        }

    @Test
    fun aGameThatPublishesNoManifestKeepsItsCopy() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            val repo = repository()

            assertEquals(RefreshOutcome.CHECKED, repo.refresh(listOf(game)), "the site answered (404)")
            assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
        }

    @Test
    fun unsafeOrInvalidManifestsAreIgnored() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            val repo = repository()
            for (bad in listOf(
                manifest("v2", mapOf("index.html" to "x".encodeToByteArray(), "../evil.js" to "x".encodeToByteArray())),
                manifest("v2", mapOf("app.js" to "x".encodeToByteArray())),
                manifest("", mapOf("index.html" to "x".encodeToByteArray())),
                "not json".encodeToByteArray(),
            )) {
                site.clear()
                site["index.html"] = "x".encodeToByteArray()
                site["../evil.js"] = "x".encodeToByteArray()
                site["offline.json"] = bad
                assertEquals(RefreshOutcome.CHECKED, repo.refresh(listOf(game)))
                assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
            }
            assertFalse(fs.exists("/data/evil.js".toPath()))
        }

    @Test
    fun withoutStorageTheBundledCopyIsUsedAndNothingIsChecked() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            val repo = repository(storage = null)

            assertEquals(RefreshOutcome.UNSUPPORTED, repo.refresh(listOf(game)))
            assertEquals("bundled", repo.localCopy(game.id).text("index.html"))
            assertEquals(false, repo.copyInfo(game.id)?.downloaded)
            assertTrue(requests.isEmpty())
        }

    @Test
    fun aVersionAGameIsPlayingFromIsKeptUntilTheNextStart() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            val repo = repository()
            site.holds("v2", mapOf("index.html" to "two"))
            repo.refresh(listOf(game))
            val playing = repo.localCopy(game.id)

            site.holds("v3", mapOf("index.html" to "three"))
            repo.refresh(listOf(game))

            assertEquals("two", playing.text("index.html"), "the open game keeps its files")
            assertEquals("three", repo.localCopy(game.id).text("index.html"))

            // Next app start: nothing is open, so older versions go.
            site.holds("v4", mapOf("index.html" to "four"))
            repository().refresh(listOf(game))
            val versions = fs.list(root / game.id).filter { it.name.startsWith("v-") }
            assertEquals(1, versions.size)
            assertEquals("four", repository().localCopy(game.id).text("index.html"))
        }

    @Test
    fun pathsOutsideTheCopyReadNothing() =
        runTest {
            bundledFiles.holds("v1", mapOf("index.html" to "bundled"))
            val copy = repository().localCopy(game.id)
            assertNull(copy.read("../offline-games/x"))
            assertNull(copy.read("/etc/passwd"))
            assertNull(repository().copyInfo("../math-clash"))
        }
}
