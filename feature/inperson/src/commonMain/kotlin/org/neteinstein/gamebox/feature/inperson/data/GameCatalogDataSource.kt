package org.neteinstein.gamebox.feature.inperson.data

import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.feature.inperson.resources.Res

/** Raw catalog JSON for a language. */
fun interface GameCatalogDataSource {
    suspend fun load(language: AppLanguage): String
}

/** Reads the snapshot bundled in composeResources/files (works offline on every platform). */
class BundledGameCatalogDataSource : GameCatalogDataSource {
    @OptIn(ExperimentalResourceApi::class)
    override suspend fun load(language: AppLanguage): String = Res.readBytes("files/games.${language.tag}.json").decodeToString()
}
