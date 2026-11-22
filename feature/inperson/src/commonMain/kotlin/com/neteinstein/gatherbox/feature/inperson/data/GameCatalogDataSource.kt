package com.neteinstein.gatherbox.feature.inperson.data

import com.neteinstein.gatherbox.core.model.AppLanguage
import com.neteinstein.gatherbox.feature.inperson.resources.Res
import org.jetbrains.compose.resources.ExperimentalResourceApi

/** Raw catalog JSON for a language. */
fun interface GameCatalogDataSource {
    suspend fun load(language: AppLanguage): String
}

/** Reads the snapshot bundled in composeResources/files (works offline on every platform). */
class BundledGameCatalogDataSource : GameCatalogDataSource {
    @OptIn(ExperimentalResourceApi::class)
    override suspend fun load(language: AppLanguage): String = Res.readBytes("files/games.${language.tag}.json").decodeToString()
}
