package com.geowake

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.PermissionAwareActivity
import com.facebook.react.modules.core.PermissionListener
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

class GeoWakeModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var permissionPromise: Promise? = null
    private var soundPromise: Promise? = null

    init {
        ctx.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
                if (requestCode != SOUND_REQUEST_CODE) return
                val promise = soundPromise ?: return
                soundPromise = null
                val uri = if (resultCode == Activity.RESULT_OK) {
                    data?.getParcelableExtra<Uri>(RingtoneManager.EXTRA_RINGTONE_PICKED_URI)
                } else {
                    null
                }
                promise.resolve(uri?.toString())
            }
        })
    }

    override fun getName() = "GeoWakeModule"

    @ReactMethod
    @Suppress("DEPRECATION")
    fun searchAddresses(query: String, promise: Promise) {
        scope.launch {
            try {
                if (!android.location.Geocoder.isPresent()) {
                    promise.reject("UNAVAILABLE", "Address search unavailable on this phone.")
                    return@launch
                }
                val matches = android.location.Geocoder(ctx).getFromLocationName(query, 5).orEmpty()
                val results = Arguments.createArray()
                for (address in matches) {
                    if (!address.hasLatitude() || !address.hasLongitude()) continue
                    val label = address.getAddressLine(0) ?: address.featureName ?: continue
                    results.pushMap(Arguments.createMap().apply {
                        putString("description", label)
                        putDouble("latitude", address.latitude)
                        putDouble("longitude", address.longitude)
                    })
                }
                promise.resolve(results)
            } catch (error: Exception) {
                promise.reject("SEARCH_FAILED", "Address search unavailable.")
            }
        }
    }

    @ReactMethod
    fun requestPermissions(promise: Promise) {
        val activity = currentActivity as? PermissionAwareActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Open GeoWake to grant permissions.")
            return
        }
        if (permissionPromise != null) {
            promise.reject("PERMISSION_REQUEST_IN_PROGRESS", "A permission request is already in progress.")
            return
        }

        val permissions = mutableListOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
        if (Build.VERSION.SDK_INT >= 33) permissions.add(Manifest.permission.POST_NOTIFICATIONS)
        val missing = permissions.filter {
            ContextCompat.checkSelfPermission(ctx, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isEmpty()) {
            promise.resolve(permissionStatus())
            return
        }

        permissionPromise = promise
        try {
            activity.requestPermissions(
                missing.toTypedArray(),
                PERMISSIONS_REQUEST_CODE,
                PermissionListener { requestCode, _, _ ->
                    if (requestCode == PERMISSIONS_REQUEST_CODE) {
                        permissionPromise?.resolve(permissionStatus())
                        permissionPromise = null
                        true
                    } else {
                        false
                    }
                }
            )
        } catch (error: Exception) {
            permissionPromise = null
            promise.reject("PERMISSION_REQUEST_FAILED", error)
        }
    }

    @ReactMethod
    fun getPermissionStatus(promise: Promise) {
        promise.resolve(permissionStatus())
    }

    @ReactMethod
    fun openAppSettings(promise: Promise) {
        openSettings(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}")), promise)
    }

    @ReactMethod
    fun openBackgroundLocationSettings(promise: Promise) {
        openAppSettings(promise)
    }

    @ReactMethod
    fun openBatteryOptimizationSettings(promise: Promise) {
        openSettings(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), promise)
    }

    @ReactMethod
    fun canScheduleExactAlarms(promise: Promise) {
        val allowed = Build.VERSION.SDK_INT < 31 || ctx.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
        promise.resolve(allowed)
    }

    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        if (Build.VERSION.SDK_INT < 31) {
            promise.resolve(null)
            return
        }
        openSettings(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${ctx.packageName}")), promise)
    }

    @ReactMethod
    fun pickAlarmSound(currentUri: String?, promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Open GeoWake to choose an alarm sound.")
            return
        }
        if (soundPromise != null) {
            promise.reject("SOUND_PICKER_IN_PROGRESS", "The sound picker is already open.")
            return
        }

        val intent = Intent(RingtoneManager.ACTION_RINGTONE_PICKER).apply {
            putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_ALARM)
            putExtra(RingtoneManager.EXTRA_RINGTONE_TITLE, "Choose alarm sound")
            putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false)
            putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true)
            putExtra(RingtoneManager.EXTRA_RINGTONE_DEFAULT_URI, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM))
            val existing = currentUri?.takeIf { it != "default" }?.let(Uri::parse)
            putExtra(RingtoneManager.EXTRA_RINGTONE_EXISTING_URI, existing)
        }
        try {
            soundPromise = promise
            activity.startActivityForResult(intent, SOUND_REQUEST_CODE)
        } catch (error: Exception) {
            soundPromise = null
            promise.reject("SOUND_PICKER_FAILED", error)
        }
    }

    @ReactMethod
    fun saveAlarm(map: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val alarm = AlarmEntity(
                    id = map.getString("id") ?: throw IllegalArgumentException("Alarm id is required."),
                    title = map.getString("title")?.trim()?.takeIf(String::isNotEmpty)
                        ?: throw IllegalArgumentException("Alarm title is required."),
                    address = map.getString("address")?.trim()?.takeIf(String::isNotEmpty)
                        ?: throw IllegalArgumentException("Destination address is required."),
                    latitude = map.getDouble("latitude"),
                    longitude = map.getDouble("longitude"),
                    radius = map.getDouble("radius").toFloat(),
                    enabled = map.getBoolean("enabled"),
                    sound = map.getString("sound") ?: "default",
                    vibration = map.getBoolean("vibration"),
                    snoozeMinutes = map.getInt("snoozeMinutes"),
                    createdAt = map.getDouble("createdAt").toLong()
                )
                require(alarm.latitude in -90.0..90.0 && alarm.longitude in -180.0..180.0) {
                    "Destination coordinates are invalid."
                }
                require(alarm.radius in 100f..1000f && alarm.snoozeMinutes in setOf(5, 10, 15)) {
                    "Alarm radius or snooze duration is invalid."
                }
                val dao = GeoWakeDatabase.get(ctx).alarms()
                if (alarm.enabled) requireLocationPermissions()
                val enabledCount = dao.enabled().count { it.id != alarm.id } + if (alarm.enabled) 1 else 0
                require(enabledCount <= 100) { "Android supports at most 100 active destination alarms." }
                AlarmScheduler.cancel(ctx, alarm.id)
                dao.upsert(alarm)
                syncMonitoring()
                withContext(Dispatchers.Main) { promise.resolve(null) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("SAVE_FAILED", error) }
            }
        }
    }

    @ReactMethod
    fun getAlarms(promise: Promise) {
        scope.launch {
            try {
                val alarms = GeoWakeDatabase.get(ctx).alarms().all()
                val result = Arguments.createArray()
                alarms.forEach { alarm ->
                    result.pushMap(Arguments.createMap().apply {
                        putString("id", alarm.id)
                        putString("title", alarm.title)
                        putString("address", alarm.address)
                        putDouble("latitude", alarm.latitude)
                        putDouble("longitude", alarm.longitude)
                        putInt("radius", alarm.radius.toInt())
                        putBoolean("enabled", alarm.enabled)
                        putString("sound", alarm.sound)
                        putBoolean("vibration", alarm.vibration)
                        putInt("snoozeMinutes", alarm.snoozeMinutes)
                        putDouble("createdAt", alarm.createdAt.toDouble())
                    })
                }
                withContext(Dispatchers.Main) { promise.resolve(result) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("LOAD_FAILED", error) }
            }
        }
    }

    @ReactMethod
    fun setAlarmEnabled(id: String, enabled: Boolean, promise: Promise) {
        scope.launch {
            try {
                val dao = GeoWakeDatabase.get(ctx).alarms()
                if (enabled) requireLocationPermissions()
                if (enabled && dao.byId(id)?.enabled != true) {
                    require(dao.enabled().size < 100) { "Android supports at most 100 active destination alarms." }
                }
                AlarmScheduler.cancel(ctx, id)
                dao.setSnoozeAt(id, null)
                dao.setEnabled(id, enabled)
                syncMonitoring()
                withContext(Dispatchers.Main) { promise.resolve(null) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("UPDATE_FAILED", error) }
            }
        }
    }

    @ReactMethod
    fun deleteAlarm(id: String, promise: Promise) {
        scope.launch {
            try {
                AlarmScheduler.cancel(ctx, id)
                GeoWakeDatabase.get(ctx).alarms().delete(id)
                syncMonitoring()
                withContext(Dispatchers.Main) { promise.resolve(null) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("DELETE_FAILED", error) }
            }
        }
    }

    @ReactMethod
    fun startMonitoring(promise: Promise) {
        scope.launch {
            try {
                syncMonitoring()
                withContext(Dispatchers.Main) { promise.resolve(null) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("MONITOR_START_FAILED", error) }
            }
        }
    }

    @ReactMethod
    fun stopRinging(promise: Promise) {
        ctx.stopService(Intent(ctx, RingingService::class.java))
        promise.resolve(null)
    }

    @ReactMethod
    fun getCurrentLocation(promise: Promise) {
        if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED
        ) {
            promise.reject("LOCATION_PERMISSION_REQUIRED", "Allow location access to calculate distance.")
            return
        }
        val token = CancellationTokenSource()
        LocationServices.getFusedLocationProviderClient(ctx)
            .getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, token.token)
            .addOnSuccessListener { location ->
                if (location == null) {
                    promise.resolve(null)
                } else {
                    promise.resolve(Arguments.createMap().apply {
                        putDouble("latitude", location.latitude)
                        putDouble("longitude", location.longitude)
                    })
                }
            }
            .addOnFailureListener { promise.reject("LOCATION_FAILED", it) }
    }

    @ReactMethod
    fun getDistances(promise: Promise) {
        scope.launch {
            try {
                val hasLocationPermission =
                    ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
                        ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                if (!hasLocationPermission) throw SecurityException("Allow location access to calculate distance.")
                val location = LocationServices.getFusedLocationProviderClient(ctx)
                    .getCurrentLocation(Priority.PRIORITY_BALANCED_POWER_ACCURACY, CancellationTokenSource().token)
                    .await()
                    ?: throw IllegalStateException("No current location fix is available.")
                val distances = Arguments.createMap()
                GeoWakeDatabase.get(ctx).alarms().enabled().forEach { alarm ->
                    distances.putDouble(
                        alarm.id,
                        DistanceCalculator.meters(location.latitude, location.longitude, alarm.latitude, alarm.longitude)
                    )
                }
                withContext(Dispatchers.Main) { promise.resolve(distances) }
            } catch (error: Exception) {
                withContext(Dispatchers.Main) { promise.reject("DISTANCE_FAILED", error) }
            }
        }
    }

    private fun permissionStatus() = Arguments.createMap().apply {
        val fine = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        putBoolean("fine", fine)
        putBoolean(
            "background",
            Build.VERSION.SDK_INT < 29 ||
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
        )
        putBoolean(
            "notifications",
            Build.VERSION.SDK_INT < 33 ||
                ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        )
        putBoolean("precise", fine)
        putBoolean("coarse", coarse)
    }

    private suspend fun syncMonitoring() {
        val enabled = GeoWakeDatabase.get(ctx).alarms().enabled()
        GeofenceManager(ctx).refresh()
        if (enabled.isNotEmpty()) {
            ContextCompat.startForegroundService(ctx, Intent(ctx, LocationMonitorService::class.java))
        } else {
            ctx.stopService(Intent(ctx, LocationMonitorService::class.java))
        }
    }

    private fun requireLocationPermissions() {
        val fine = ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val background = Build.VERSION.SDK_INT < 29 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!fine || !background) {
            throw SecurityException("Allow precise and all-time location to enable a destination alarm.")
        }
    }

    private fun openSettings(intent: Intent, promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Open GeoWake to change this setting.")
            return
        }
        try {
            activity.startActivity(intent)
            promise.resolve(null)
        } catch (error: Exception) {
            promise.reject("SETTINGS_UNAVAILABLE", error)
        }
    }

    override fun invalidate() {
        scope.cancel()
        super.invalidate()
    }

    companion object {
        private const val PERMISSIONS_REQUEST_CODE = 7210
        private const val SOUND_REQUEST_CODE = 7211
        private const val TAG = "GeoWakeModule"
    }
}
