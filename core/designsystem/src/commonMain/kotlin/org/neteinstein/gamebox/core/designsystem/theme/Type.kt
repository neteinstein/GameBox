package org.neteinstein.gamebox.core.designsystem.theme

import androidx.compose.material3.Typography
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import org.jetbrains.compose.resources.Font
import org.neteinstein.gamebox.core.designsystem.resources.Res
import org.neteinstein.gamebox.core.designsystem.resources.bricolage_bold
import org.neteinstein.gamebox.core.designsystem.resources.bricolage_extrabold
import org.neteinstein.gamebox.core.designsystem.resources.bricolage_semibold
import org.neteinstein.gamebox.core.designsystem.resources.nunito_bold
import org.neteinstein.gamebox.core.designsystem.resources.nunito_extrabold
import org.neteinstein.gamebox.core.designsystem.resources.nunito_regular
import org.neteinstein.gamebox.core.designsystem.resources.nunito_semibold

@Composable
private fun displayFamily() =
    FontFamily(
        Font(Res.font.bricolage_semibold, FontWeight.SemiBold),
        Font(Res.font.bricolage_bold, FontWeight.Bold),
        Font(Res.font.bricolage_extrabold, FontWeight.ExtraBold),
    )

@Composable
private fun bodyFamily() =
    FontFamily(
        Font(Res.font.nunito_regular, FontWeight.Normal),
        Font(Res.font.nunito_semibold, FontWeight.SemiBold),
        Font(Res.font.nunito_bold, FontWeight.Bold),
        Font(Res.font.nunito_extrabold, FontWeight.ExtraBold),
    )

/** Bricolage Grotesque for display/headlines, Nunito for everything people read. */
@Composable
internal fun gameBoxTypography(): Typography {
    val display = displayFamily()
    val body = bodyFamily()
    val base = Typography()

    fun TextStyle.display(weight: FontWeight = FontWeight.ExtraBold) = copy(fontFamily = display, fontWeight = weight)

    fun TextStyle.body(weight: FontWeight = FontWeight.Normal) = copy(fontFamily = body, fontWeight = weight)
    return Typography(
        displayLarge = base.displayLarge.display().copy(letterSpacing = (-1.5).sp),
        displayMedium = base.displayMedium.display().copy(letterSpacing = (-1).sp),
        displaySmall = base.displaySmall.display().copy(letterSpacing = (-0.5).sp),
        headlineLarge = base.headlineLarge.display(),
        headlineMedium = base.headlineMedium.display(),
        headlineSmall = base.headlineSmall.display(FontWeight.Bold),
        titleLarge = base.titleLarge.display(FontWeight.Bold),
        titleMedium = base.titleMedium.body(FontWeight.ExtraBold),
        titleSmall = base.titleSmall.body(FontWeight.Bold),
        bodyLarge = base.bodyLarge.body(),
        bodyMedium = base.bodyMedium.body(),
        bodySmall = base.bodySmall.body(),
        labelLarge = base.labelLarge.body(FontWeight.ExtraBold),
        labelMedium = base.labelMedium.body(FontWeight.Bold),
        labelSmall = base.labelSmall.body(FontWeight.Bold),
    )
}
