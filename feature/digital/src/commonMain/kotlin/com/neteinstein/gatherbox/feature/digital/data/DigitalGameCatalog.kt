package com.neteinstein.gatherbox.feature.digital.data

import com.neteinstein.gatherbox.core.model.AppLanguage
import com.neteinstein.gatherbox.core.model.DigitalGame
import com.neteinstein.gatherbox.core.model.DigitalSection

/**
 * The games of https://www.pedrovicente.pt/my-games that have a playable web build. Titles and
 * descriptions are copied verbatim from docs/source/my-games.<lang>.html; keep them in sync with
 * the site (see AGENTS.md, "Source content"). Moral Hazard is left out: it has no web build yet.
 */
internal object DigitalGameCatalog {
    private class Entry(
        val id: String,
        val title: String,
        val playUrl: String,
        val section: DigitalSection,
        val minPlayers: Int?,
        val maxPlayers: Int?,
        val iconKey: String,
        val sourceUrl: String?,
        val description: Map<AppLanguage, String>,
    )

    private val entries =
        listOf(
            Entry(
                id = "math-clash",
                title = "MathClash",
                playUrl = "https://neteinstein.github.io/MathClash/",
                section = DigitalSection.EDUCATION,
                minPlayers = 2,
                maxPlayers = 4,
                iconKey = "math_clash",
                sourceUrl = null,
                description =
                    mapOf(
                        AppLanguage.EN to
                            "A maths game for 2 to 4 players at the same time: answer the sums right and paint the board in your colour. " +
                            "Two on a phone, three (on a triangle board) or four on a tablet.",
                        AppLanguage.PT to
                            "Um jogo de matemática para 2 a 4 jogadores em simultâneo: acerta nas contas e pinta o tabuleiro " +
                            "com a tua cor. " +
                            "Dois num telemóvel, três (num tabuleiro em triângulo) ou quatro num tablet.",
                    ),
            ),
            Entry(
                id = "memory-clash",
                title = "Memory Clash",
                playUrl = "https://neteinstein.github.io/MemoryClash/",
                section = DigitalSection.EDUCATION,
                minPlayers = 2,
                maxPlayers = 4,
                iconKey = "memory_clash",
                sourceUrl = null,
                description =
                    mapOf(
                        AppLanguage.EN to
                            "A memory game for 2 to 4 players at the same time: repeat the sequences and conquer the board. " +
                            "Two on a phone, three (on a triangle board) or four on a tablet.",
                        AppLanguage.PT to
                            "Um jogo de memória para 2 a 4 jogadores em simultâneo: repete as sequências e conquista o tabuleiro. " +
                            "Dois num telemóvel, três (num tabuleiro em triângulo) ou quatro num tablet.",
                    ),
            ),
            Entry(
                id = "multiquest",
                title = "MultiQuest",
                playUrl = "https://neteinstein.github.io/MultiQuest/",
                section = DigitalSection.EDUCATION,
                minPlayers = 2,
                maxPlayers = 6,
                iconKey = "multiquest",
                sourceUrl = "https://github.com/neteinstein/MultiQuest",
                description =
                    mapOf(
                        AppLanguage.EN to
                            "A quiz board game for 2 to 6 players on one device: roll the die, answer questions on maths, Portuguese " +
                            "history, science, Portuguese and English, and be the first to land exactly on square 75. Each player picks " +
                            "their own difficulty.",
                        AppLanguage.PT to
                            "Um jogo de tabuleiro de perguntas para 2 a 6 jogadores no mesmo dispositivo: lança o dado, responde a " +
                            "perguntas de matemática, história de Portugal, ciências, português e inglês, e sê o primeiro a chegar " +
                            "exatamente à casa 75. Cada jogador escolhe a sua dificuldade.",
                    ),
            ),
            Entry(
                id = "halloween-minder",
                title = "Halloween Minder",
                playUrl = "https://mindera.github.io/Halloween-Minder/",
                section = DigitalSection.FESTIVE,
                minPlayers = null,
                maxPlayers = null,
                iconKey = "halloween_minder",
                sourceUrl = null,
                description =
                    mapOf(
                        AppLanguage.EN to
                            "A spooky, silly maze game: shoot eyeballs at zombies, witches and pumpkins, grab the IT bits and survive " +
                            "100 levels. Made with love at Mindera.",
                        AppLanguage.PT to
                            "Um jogo de labirinto assustador e parvo: dispara globos oculares a zombies, bruxas e abóboras, apanha os " +
                            "bits de TI e sobrevive a 100 níveis. Feito com carinho na Mindera.",
                    ),
            ),
        )

    fun games(language: AppLanguage): List<DigitalGame> =
        entries.map { e ->
            DigitalGame(
                id = e.id,
                title = e.title,
                description = e.description.getValue(language),
                playUrl = e.playUrl,
                section = e.section,
                minPlayers = e.minPlayers,
                maxPlayers = e.maxPlayers,
                iconKey = e.iconKey,
                sourceUrl = e.sourceUrl,
            )
        }
}
