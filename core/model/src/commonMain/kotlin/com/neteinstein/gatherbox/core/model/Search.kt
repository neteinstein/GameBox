package com.neteinstein.gatherbox.core.model

private val diacritics: Map<Char, Char> =
    buildMap {
        "àáâãäå".forEach { put(it, 'a') }
        "çć".forEach { put(it, 'c') }
        "èéêë".forEach { put(it, 'e') }
        "ìíîï".forEach { put(it, 'i') }
        "ñ".forEach { put(it, 'n') }
        "òóôõö".forEach { put(it, 'o') }
        "ùúûü".forEach { put(it, 'u') }
        "ýÿ".forEach { put(it, 'y') }
    }

/**
 * Lower-cases, strips Latin diacritics and collapses punctuation to spaces, so "Balão" matches
 * "balao" and "ping-pong" matches "ping pong". Pure Kotlin: java.text.Normalizer is JVM-only.
 */
fun String.normalizedForSearch(): String {
    val out = StringBuilder(length)
    var lastWasSpace = true
    for (raw in lowercase()) {
        val c = diacritics[raw] ?: raw
        if (c.isLetterOrDigit()) {
            out.append(c)
            lastWasSpace = false
        } else if (!lastWasSpace) {
            out.append(' ')
            lastWasSpace = true
        }
    }
    return out.toString().trimEnd()
}
