package com.neteinstein.gatherbox.feature.inperson.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material3.AssistChip
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.neteinstein.gatherbox.core.model.GameFilter
import com.neteinstein.gatherbox.core.model.GroupSize
import com.neteinstein.gatherbox.core.model.Place
import com.neteinstein.gatherbox.core.model.YoungestPlayer
import com.neteinstein.gatherbox.feature.inperson.resources.Res
import com.neteinstein.gatherbox.feature.inperson.resources.filter_age
import com.neteinstein.gatherbox.feature.inperson.resources.filter_age_adults
import com.neteinstein.gatherbox.feature.inperson.resources.filter_indoors
import com.neteinstein.gatherbox.feature.inperson.resources.filter_large
import com.neteinstein.gatherbox.feature.inperson.resources.filter_no_materials
import com.neteinstein.gatherbox.feature.inperson.resources.filter_outdoors
import com.neteinstein.gatherbox.feature.inperson.resources.filter_pairs
import com.neteinstein.gatherbox.feature.inperson.resources.filter_small
import com.neteinstein.gatherbox.feature.inperson.resources.filters_clear
import org.jetbrains.compose.resources.stringResource

/** Callbacks of [FilterBar], grouped so screens pass one object. */
data class FilterActions(
    val onPlace: (Place?) -> Unit,
    val onYoungest: (YoungestPlayer?) -> Unit,
    val onGroupSize: (GroupSize?) -> Unit,
    val onNoMaterials: () -> Unit,
    val onClear: () -> Unit,
)

/** A horizontally scrolling row of single-choice chip groups. Tapping a selected chip clears it. */
@Composable
fun FilterBar(
    filter: GameFilter,
    actions: FilterActions,
    modifier: Modifier = Modifier,
    contentPadding: PaddingValues = PaddingValues(horizontal = 16.dp),
) {
    Row(
        modifier = modifier.horizontalScroll(rememberScrollState()).padding(contentPadding),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        AnimatedVisibility(filter.hasRefinements, enter = fadeIn() + expandHorizontally(), exit = fadeOut() + shrinkHorizontally()) {
            AssistChip(
                onClick = actions.onClear,
                label = { Text(stringResource(Res.string.filters_clear)) },
                leadingIcon = { Icon(Icons.Filled.Clear, contentDescription = null) },
            )
        }
        Place.entries.forEach { place ->
            Chip(
                selected = filter.place == place,
                label =
                    if (place ==
                        Place.INDOORS
                    ) {
                        "🏠 " + stringResource(Res.string.filter_indoors)
                    } else {
                        "🌳 " + stringResource(Res.string.filter_outdoors)
                    },
                onClick = { actions.onPlace(if (filter.place == place) null else place) },
            )
        }
        YoungestPlayer.entries.forEach { youngest ->
            val label =
                if (youngest == YoungestPlayer.ADULTS) {
                    stringResource(Res.string.filter_age_adults)
                } else {
                    stringResource(Res.string.filter_age, "${youngest.age}")
                }
            Chip(
                selected = filter.youngestPlayer == youngest,
                label = "🎂 $label",
                onClick = { actions.onYoungest(if (filter.youngestPlayer == youngest) null else youngest) },
            )
        }
        GroupSize.entries.forEach { size ->
            val label =
                when (size) {
                    GroupSize.PAIRS -> "👯 " + stringResource(Res.string.filter_pairs)
                    GroupSize.SMALL -> "👥 " + stringResource(Res.string.filter_small)
                    GroupSize.LARGE -> "🎪 " + stringResource(Res.string.filter_large)
                }
            Chip(
                selected = filter.groupSize == size,
                label = label,
                onClick = { actions.onGroupSize(if (filter.groupSize == size) null else size) },
            )
        }
        Chip(
            selected = filter.noMaterialsOnly,
            label = "🙌 " + stringResource(Res.string.filter_no_materials),
            onClick = actions.onNoMaterials,
        )
    }
}

@Composable
private fun Chip(
    selected: Boolean,
    label: String,
    onClick: () -> Unit,
) {
    FilterChip(
        selected = selected,
        onClick = onClick,
        label = { Text(label, style = MaterialTheme.typography.labelLarge) },
        leadingIcon = if (selected) ({ Icon(Icons.Filled.Check, contentDescription = null) }) else null,
        shape = MaterialTheme.shapes.small,
        colors =
            FilterChipDefaults.filterChipColors(
                selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
                selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer,
                selectedLeadingIconColor = MaterialTheme.colorScheme.onPrimaryContainer,
            ),
    )
}
