package org.neteinstein.gamebox.core.model

/** The content languages the catalog ships in. Anything else falls back to [EN]. */
enum class AppLanguage(
    val tag: String,
    /** The language's name in itself, as language pickers show it (never translated). */
    val nativeName: String,
) {
    EN("en", "English"),
    PT("pt", "Português"),
    ;

    companion object {
        fun fromTag(tag: String?): AppLanguage {
            val primary = tag?.substringBefore('-')?.substringBefore('_')?.lowercase()
            return entries.firstOrNull { it.tag == primary } ?: EN
        }
    }
}

/** Supplies the device language; implemented in the app shell, faked in tests. */
fun interface LanguageProvider {
    fun current(): AppLanguage
}
