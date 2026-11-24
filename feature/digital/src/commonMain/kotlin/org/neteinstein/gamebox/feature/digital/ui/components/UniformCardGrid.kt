package org.neteinstein.gamebox.feature.digital.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp

private object FullSpan

/** Marks a [UniformCardGrid] child (header, section title…) that takes a whole row. */
fun Modifier.fullSpan(): Modifier = layoutId(FullSpan)

/**
 * An adaptive grid (columns of at least [minCellWidth]) where every card gets the same size: the
 * height of the tallest card, so boxes line up whatever the length of their text. Children marked
 * with [fullSpan] take the full width at their natural height. Not lazy: meant for short lists.
 */
@Composable
fun UniformCardGrid(
    minCellWidth: Dp,
    spacing: Dp,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Layout(content, modifier) { measurables, constraints ->
        val gap = spacing.roundToPx()
        val width = constraints.maxWidth
        val columns = ((width + gap) / (minCellWidth.roundToPx() + gap)).coerceAtLeast(1)
        val cellWidth = ((width - gap * (columns - 1)) / columns).coerceAtLeast(0)
        val cellHeight =
            measurables.filter { it.layoutId != FullSpan }.maxOfOrNull { it.maxIntrinsicHeight(cellWidth) } ?: 0

        val placed = mutableListOf<Triple<Placeable, Int, Int>>()
        var y = 0
        var column = 0
        measurables.forEach { measurable ->
            if (measurable.layoutId == FullSpan) {
                if (column > 0) {
                    y += cellHeight + gap
                    column = 0
                }
                val placeable = measurable.measure(Constraints(minWidth = width, maxWidth = width))
                placed += Triple(placeable, 0, y)
                y += placeable.height + gap
            } else {
                val placeable = measurable.measure(Constraints.fixed(cellWidth, cellHeight))
                placed += Triple(placeable, column * (cellWidth + gap), y)
                column++
                if (column == columns) {
                    y += cellHeight + gap
                    column = 0
                }
            }
        }
        if (column > 0) y += cellHeight + gap
        layout(width, (y - gap).coerceAtLeast(0)) {
            placed.forEach { (placeable, x, top) -> placeable.place(x, top) }
        }
    }
}
