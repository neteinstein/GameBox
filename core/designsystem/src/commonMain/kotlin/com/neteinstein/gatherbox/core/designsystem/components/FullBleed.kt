package com.neteinstein.gatherbox.core.designsystem.components

import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.Dp

/**
 * Lets an item of a padded lazy list/grid (e.g. a header) span the full width, cancelling
 * [horizontalPadding] of the container's content padding on both sides.
 */
fun Modifier.fullBleed(horizontalPadding: Dp): Modifier =
    layout { measurable, constraints ->
        val extra = horizontalPadding.roundToPx() * 2
        val width = constraints.maxWidth + extra
        val placeable = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
        layout(constraints.maxWidth, placeable.height) { placeable.place(-extra / 2, 0) }
    }
