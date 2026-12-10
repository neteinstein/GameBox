package org.neteinstein.gamebox.feature.settings.ui.screens

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.jetbrains.compose.resources.stringResource
import org.koin.compose.viewmodel.koinViewModel
import org.neteinstein.gamebox.core.designsystem.theme.GameBoxTheme
import org.neteinstein.gamebox.core.model.AppLanguage
import org.neteinstein.gamebox.core.model.ThemeMode
import org.neteinstein.gamebox.feature.settings.domain.OfflineGame
import org.neteinstein.gamebox.feature.settings.resources.Res
import org.neteinstein.gamebox.feature.settings.resources.app_name
import org.neteinstein.gamebox.feature.settings.resources.cd_back
import org.neteinstein.gamebox.feature.settings.resources.pedro_vicente_name
import org.neteinstein.gamebox.feature.settings.resources.pedrovicente_site
import org.neteinstein.gamebox.feature.settings.resources.section_about
import org.neteinstein.gamebox.feature.settings.resources.section_app_preferences
import org.neteinstein.gamebox.feature.settings.resources.section_offline_games
import org.neteinstein.gamebox.feature.settings.resources.settings_about_description
import org.neteinstein.gamebox.feature.settings.resources.settings_about_source
import org.neteinstein.gamebox.feature.settings.resources.settings_footer
import org.neteinstein.gamebox.feature.settings.resources.settings_language_automatic
import org.neteinstein.gamebox.feature.settings.resources.settings_language_hint
import org.neteinstein.gamebox.feature.settings.resources.settings_language_title
import org.neteinstein.gamebox.feature.settings.resources.settings_offline_bundled
import org.neteinstein.gamebox.feature.settings.resources.settings_offline_downloaded
import org.neteinstein.gamebox.feature.settings.resources.settings_offline_hint
import org.neteinstein.gamebox.feature.settings.resources.settings_offline_version_updated
import org.neteinstein.gamebox.feature.settings.resources.settings_theme_dark
import org.neteinstein.gamebox.feature.settings.resources.settings_theme_light
import org.neteinstein.gamebox.feature.settings.resources.settings_theme_subtitle
import org.neteinstein.gamebox.feature.settings.resources.settings_theme_system
import org.neteinstein.gamebox.feature.settings.resources.settings_theme_title
import org.neteinstein.gamebox.feature.settings.resources.settings_title
import org.neteinstein.gamebox.feature.settings.resources.settings_version_format
import org.neteinstein.gamebox.feature.settings.ui.components.rememberAppVersion

private const val PEDRO_VICENTE_URL = "https://www.pedrovicente.pt"

@Composable
fun SettingsScreen(
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    viewModel: SettingsViewModel = koinViewModel(),
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    SettingsContent(
        state = state,
        versionName = rememberAppVersion(),
        onBack = onBack,
        onThemeModeSelect = viewModel::onThemeModeSelect,
        onLanguageSelect = viewModel::onLanguageSelect,
        modifier = modifier,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsContent(
    state: SettingsUiState,
    versionName: String,
    onBack: () -> Unit,
    onThemeModeSelect: (ThemeMode) -> Unit,
    onLanguageSelect: (AppLanguage?) -> Unit,
    modifier: Modifier = Modifier,
) {
    Scaffold(
        modifier = modifier,
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text(stringResource(Res.string.settings_title), fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = stringResource(Res.string.cd_back))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { innerPadding ->
        Box(Modifier.fillMaxSize().padding(innerPadding), contentAlignment = Alignment.TopCenter) {
            Column(
                Modifier
                    .widthIn(max = 720.dp)
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
            ) {
                SectionTitle(stringResource(Res.string.section_app_preferences))
                SettingsCard {
                    ThemeModeSelector(selected = state.themeMode, onThemeModeSelect = onThemeModeSelect)
                    HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    LanguagePicker(selected = state.language, onLanguageSelect = onLanguageSelect)
                }

                if (state.offlineGames.isNotEmpty()) {
                    Spacer(Modifier.height(24.dp))

                    SectionTitle(stringResource(Res.string.section_offline_games))
                    SettingsCard { OfflineGamesSection(state.offlineGames) }
                }

                Spacer(Modifier.height(24.dp))

                SectionTitle(stringResource(Res.string.section_about))
                SettingsCard { AboutSection(versionName) }

                Spacer(Modifier.height(32.dp))

                Footer(Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        style = MaterialTheme.typography.titleMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(bottom = 12.dp),
    )
}

@Composable
private fun SettingsCard(content: @Composable ColumnScope.() -> Unit) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLowest),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier.fillMaxWidth(),
        content = content,
    )
}

/** Light, dark, or follow the OS. */
@Composable
private fun ThemeModeSelector(
    selected: ThemeMode,
    onThemeModeSelect: (ThemeMode) -> Unit,
) {
    Column(Modifier.padding(16.dp)) {
        Text(
            text = stringResource(Res.string.settings_theme_title),
            style = MaterialTheme.typography.bodyLarge,
            fontWeight = FontWeight.Medium,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Text(
            text = stringResource(Res.string.settings_theme_subtitle),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))
        val options = ThemeMode.entries
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            options.forEachIndexed { index, mode ->
                val isSelected = mode == selected
                SegmentedButton(
                    selected = isSelected,
                    onClick = { onThemeModeSelect(mode) },
                    shape = SegmentedButtonDefaults.itemShape(index = index, count = options.size),
                    icon = { SegmentedButtonDefaults.Icon(active = isSelected) },
                    label = { Text(stringResource(mode.labelRes()), maxLines = 1) },
                )
            }
        }
    }
}

private fun ThemeMode.labelRes() =
    when (this) {
        ThemeMode.SYSTEM -> Res.string.settings_theme_system
        ThemeMode.LIGHT -> Res.string.settings_theme_light
        ThemeMode.DARK -> Res.string.settings_theme_dark
    }

/**
 * In-app language picker, on every platform: it switches both the UI strings and the bundled game
 * catalog, which the OS-level per-app language setting alone would not do on iOS and the web.
 */
@Composable
private fun LanguagePicker(
    selected: AppLanguage?,
    onLanguageSelect: (AppLanguage?) -> Unit,
) {
    var expanded by remember { mutableStateOf(false) }
    val automatic = stringResource(Res.string.settings_language_automatic)
    Box {
        Card(
            onClick = { expanded = true },
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLowest),
            shape = RoundedCornerShape(bottomStart = 16.dp, bottomEnd = 16.dp),
        ) {
            Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("🌐", style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.width(16.dp))
                Column(Modifier.weight(1f)) {
                    Text(
                        text = stringResource(Res.string.settings_language_title),
                        style = MaterialTheme.typography.bodyLarge,
                        fontWeight = FontWeight.Medium,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Text(
                        text = selected?.nativeName ?: automatic,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Text(
                        text = stringResource(Res.string.settings_language_hint),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Icon(
                    Icons.AutoMirrored.Filled.ArrowForward,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            val options = listOf<Pair<AppLanguage?, String>>(null to automatic) + AppLanguage.entries.map { it to it.nativeName }
            options.forEach { (language, label) ->
                DropdownMenuItem(
                    text = { Text(label) },
                    trailingIcon = if (language == selected) ({ Icon(Icons.Filled.Check, contentDescription = null) }) else null,
                    onClick = {
                        expanded = false
                        onLanguageSelect(language)
                    },
                )
            }
        }
    }
}

/** Each screen game's copy on the device: its version, when it was published, and where it came from. */
@Composable
private fun OfflineGamesSection(games: List<OfflineGame>) {
    Column(Modifier.padding(vertical = 8.dp)) {
        Text(
            text = stringResource(Res.string.settings_offline_hint),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
        )
        games.forEach { game ->
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp)) {
                Text(
                    text = game.title,
                    style = MaterialTheme.typography.bodyLarge,
                    fontWeight = FontWeight.Medium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                val updatedOn = game.updatedOn
                Text(
                    text =
                        if (updatedOn != null) {
                            stringResource(Res.string.settings_offline_version_updated, game.version, updatedOn)
                        } else {
                            stringResource(Res.string.settings_version_format, game.version)
                        },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Text(
                    text =
                        stringResource(
                            if (game.downloaded) Res.string.settings_offline_downloaded else Res.string.settings_offline_bundled,
                        ),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun AboutSection(versionName: String) {
    val linkStyles = linkStyles()
    val site = stringResource(Res.string.pedrovicente_site)
    val source = stringResource(Res.string.settings_about_source, site)
    Column(Modifier.padding(16.dp)) {
        Text(
            text = "📦 " + stringResource(Res.string.app_name),
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = stringResource(Res.string.settings_version_format, versionName),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = stringResource(Res.string.settings_about_description),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = remember(source, site, linkStyles) { linked(source, site, linkStyles) },
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

/** Closing attribution line, linking the author to pedrovicente.pt. */
@Composable
private fun Footer(modifier: Modifier = Modifier) {
    val linkStyles = linkStyles()
    val author = stringResource(Res.string.pedro_vicente_name)
    val footer = stringResource(Res.string.settings_footer, author)
    Text(
        text = remember(footer, author, linkStyles) { linked(footer, author, linkStyles) },
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center,
        modifier = modifier,
    )
}

@Composable
private fun linkStyles() =
    TextLinkStyles(style = SpanStyle(color = MaterialTheme.colorScheme.primary, textDecoration = TextDecoration.Underline))

/**
 * [text] with the first occurrence of [label] linked to pedrovicente.pt. A translation that drops
 * the placeholder keeps that part as plain text instead of failing on a bad range.
 */
private fun linked(
    text: String,
    label: String,
    styles: TextLinkStyles,
): AnnotatedString =
    buildAnnotatedString {
        append(text)
        val start = text.indexOf(label)
        if (start >= 0) addLink(LinkAnnotation.Url(PEDRO_VICENTE_URL, styles), start, start + label.length)
    }

@Preview
@Composable
private fun SettingsPreview() {
    GameBoxTheme {
        SettingsContent(
            SettingsUiState(
                ThemeMode.DARK,
                AppLanguage.PT,
                listOf(
                    OfflineGame("MathClash", "1.4.0 (46c1db2)", "2026-12-10", downloaded = true),
                    OfflineGame("Halloween Minder", "30373325bb2a7379", null, downloaded = false),
                ),
            ),
            "1.0.0",
            {},
            {},
            {},
        )
    }
}
