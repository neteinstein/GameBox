package com.neteinstein.gatherbox.feature.home

import com.neteinstein.gatherbox.feature.home.domain.GetPlayCountsUseCase
import com.neteinstein.gatherbox.feature.home.domain.PlayCounts
import com.neteinstein.gatherbox.feature.home.domain.PlayCountsProvider
import com.neteinstein.gatherbox.feature.home.ui.screens.HomeViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals

@OptIn(ExperimentalCoroutinesApi::class)
class HomeViewModelTest {
    private val provider =
        object : PlayCountsProvider {
            override suspend fun inPersonCount() = 365

            override suspend fun digitalCount() = 4
        }

    @BeforeTest
    fun setUp() = Dispatchers.setMain(UnconfinedTestDispatcher())

    @AfterTest
    fun tearDown() = Dispatchers.resetMain()

    @Test
    fun loadsBothCounts() =
        runTest {
            assertEquals(PlayCounts(365, 4), GetPlayCountsUseCase(provider)())
            assertEquals(PlayCounts(365, 4), HomeViewModel(GetPlayCountsUseCase(provider)).state.value.counts)
        }
}
