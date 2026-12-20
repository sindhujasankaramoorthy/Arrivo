package com.geowake

import org.junit.Assert.assertEquals
import org.junit.Test

class DistanceCalculatorTest {
    @Test
    fun identicalCoordinatesHaveZeroDistance() {
        assertEquals(0.0, DistanceCalculator.meters(13.0827, 80.2707, 13.0827, 80.2707), 0.001)
    }

    @Test
    fun distanceIsSymmetricAndUsesEarthSurfaceDistance() {
        val forward = DistanceCalculator.meters(0.0, 0.0, 0.0, 1.0)
        val reverse = DistanceCalculator.meters(0.0, 1.0, 0.0, 0.0)
        assertEquals(111_195.0, forward, 150.0)
        assertEquals(forward, reverse, 0.001)
    }

    @Test
    fun crossingDateLineUsesShortestArc() {
        assertEquals(222.39, DistanceCalculator.meters(0.0, 179.999, 0.0, -179.999), 0.1)
    }

    @Test
    fun oppositePointsGiveFiniteHalfCircumference() {
        assertEquals(Math.PI * 6371000, DistanceCalculator.meters(0.0, 0.0, 0.0, 180.0), 0.1)
    }
}
