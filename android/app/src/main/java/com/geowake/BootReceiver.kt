package com.geowake

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.Manifest
import android.os.Build
import android.util.Log
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED && intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = GeoWakeDatabase.get(context).alarms()
                dao.pendingSnoozes().forEach { alarm ->
                    try {
                        AlarmScheduler.restore(context, alarm)
                    } catch (error: Exception) {
                        Log.e(TAG, "Could not restore snooze for alarm ${alarm.id}.", error)
                    }
                }
                val enabled = dao.enabled()
                if (enabled.isNotEmpty()) {
                    val fine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    val background = Build.VERSION.SDK_INT < 29 ||
                        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED
                    if (fine && background) {
                        GeofenceManager(context).refresh()
                        try {
                            ContextCompat.startForegroundService(context, Intent(context, LocationMonitorService::class.java))
                        } catch (error: Exception) {
                            Log.e(TAG, "Geofences were restored, but the foreground service could not be started.", error)
                        }
                    } else {
                        Log.w(TAG, "Monitoring was not restored because location permissions are missing.")
                    }
                }
            } catch (error: Exception) {
                Log.e(TAG, "Could not restore alarms after device startup.", error)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        private const val TAG = "GeoWakeBoot"
    }
}
