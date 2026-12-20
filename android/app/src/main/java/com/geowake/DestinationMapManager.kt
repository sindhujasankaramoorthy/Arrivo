package com.geowake

import android.graphics.Color
import android.widget.FrameLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.uimanager.events.RCTEventEmitter
import org.osmdroid.config.Configuration
import org.osmdroid.events.MapEventsReceiver
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.MapEventsOverlay
import org.osmdroid.views.overlay.Marker
import org.osmdroid.views.overlay.Polygon
import java.io.File

class DestinationMapManager : SimpleViewManager<DestinationMap>() {
    override fun getName() = "GeoWakeMap"
    override fun createViewInstance(context: ThemedReactContext) = DestinationMap(context)

    @ReactProp(name = "centerPoint")
    fun center(view: DestinationMap, point: ReadableMap?) {
        if (point == null) return
        view.map.controller.setZoom(point.getDouble("zoom"))
        view.map.controller.setCenter(GeoPoint(point.getDouble("latitude"), point.getDouble("longitude")))
    }

    @ReactProp(name = "destination")
    fun destination(view: DestinationMap, point: ReadableMap?) {
        view.pin.isEnabled = point != null
        view.circle.isEnabled = point != null
        if (point != null) {
            val position = GeoPoint(point.getDouble("latitude"), point.getDouble("longitude"))
            view.pin.position = position
            view.circle.points = Polygon.pointsAsCircle(position, point.getDouble("radius"))
        }
        view.map.invalidate()
    }

    @ReactProp(name = "userPoint")
    fun user(view: DestinationMap, point: ReadableMap?) {
        view.user.isEnabled = point != null
        if (point != null) {
            view.user.points = Polygon.pointsAsCircle(
                GeoPoint(point.getDouble("latitude"), point.getDouble("longitude")), 25.0
            )
        }
        view.map.invalidate()
    }

    override fun getExportedCustomDirectEventTypeConstants() =
        mutableMapOf<String, Any>("topDestination" to mapOf("registrationName" to "onDestination"))

    override fun onDropViewInstance(view: DestinationMap) {
        view.map.onDetach()
        super.onDropViewInstance(view)
    }
}

class DestinationMap(private val react: ThemedReactContext) : FrameLayout(react) {
    init {
        Configuration.getInstance().apply {
            userAgentValue = "GeoWake/1.1 (Android; com.geowake)"
            osmdroidBasePath = File(react.cacheDir, "osm")
            osmdroidTileCache = File(osmdroidBasePath, "tiles").apply { mkdirs() }
            expirationExtendedDuration = 7L * 24 * 60 * 60 * 1000
        }
    }
    val map = MapView(react)
    val pin = Marker(map).apply {
        isEnabled = false
        setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_BOTTOM)
        setOnMarkerClickListener { _, _ -> true }
    }
    val circle = Polygon(map).apply {
        isEnabled = false
        fillPaint.color = Color.parseColor("#246D5DFB")
        outlinePaint.color = Color.parseColor("#6D5DFB")
        outlinePaint.strokeWidth = 4f
    }
    val user = Polygon(map).apply {
        isEnabled = false
        fillPaint.color = Color.BLUE
        outlinePaint.color = Color.WHITE
    }

    init {
        addView(map, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        map.setTileSource(TileSourceFactory.MAPNIK)
        map.setMultiTouchControls(true)
        map.minZoomLevel = 2.0
        map.maxZoomLevel = 19.0
        map.overlays.add(MapEventsOverlay(object : MapEventsReceiver {
            @Suppress("DEPRECATION")
            override fun singleTapConfirmedHelper(p: GeoPoint): Boolean {
                val data = Arguments.createMap()
                data.putDouble("latitude", p.latitude)
                data.putDouble("longitude", p.longitude)
                react.getJSModule(RCTEventEmitter::class.java).receiveEvent(id, "topDestination", data)
                return true
            }
            override fun longPressHelper(p: GeoPoint) = false
        }))
        map.overlays.add(circle)
        map.overlays.add(user)
        map.overlays.add(pin)
    }
}
