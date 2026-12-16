package org.neteinstein.gamebox.feature.digital.data

import com.russhwolf.settings.Settings
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.isSuccess
import kotlinx.coroutines.withTimeout

/** Downloads the site's feed as text. Throws on any failure. */
fun interface DigitalCatalogFetcher {
    suspend fun fetch(): String
}

/** The last feed that parsed, kept so the list survives offline launches and bad deploys. */
interface DigitalCatalogCache {
    fun read(): String?

    fun write(raw: String)
}

class KtorDigitalCatalogFetcher(
    private val client: HttpClient,
    private val url: String = DIGITAL_CATALOG_URL,
    private val timeoutMillis: Long = 10_000,
) : DigitalCatalogFetcher {
    override suspend fun fetch(): String =
        withTimeout(timeoutMillis) {
            val response = client.get(url)
            check(response.status.isSuccess()) { "HTTP ${response.status.value}" }
            response.bodyAsText()
        }
}

class SettingsDigitalCatalogCache(
    private val settings: Settings,
) : DigitalCatalogCache {
    override fun read(): String? = settings.getStringOrNull(KEY)

    override fun write(raw: String) = settings.putString(KEY, raw)

    private companion object {
        const val KEY = "digital_catalog_json"
    }
}
