package com.geowake

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingEvent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class GeofenceReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val event = GeofencingEvent.fromIntent(intent)
        if (event == null) {
            Log.e(TAG, "Geofence broadcast could not be decoded.")
            return
        }
        if (event.hasError()) {
            Log.e(TAG, "Geofence event failed with error ${event.errorCode}.")
            return
        }
        if (event.geofenceTransition != Geofence.GEOFENCE_TRANSITION_ENTER) return
        val ids = event.triggeringGeofences?.map { it.requestId }.orEmpty()
        if (ids.isEmpty()) return

        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val dao = GeoWakeDatabase.get(context).alarms()
                ids.forEach { id ->
                    val alarm = dao.byId(id)
                    if (alarm != null && alarm.enabled && dao.claimEnabledAlarm(id) == 1) {
                        AlarmScheduler.cancel(context, id)
                        dao.setSnoozeAt(id, null)
                        try {
                            ContextCompat.startForegroundService(context, Intent(context, RingingService::class.java).apply {
                                putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarm.id)
                                putExtra("title", alarm.title)
                                putExtra("address", alarm.address)
                                putExtra("sound", alarm.sound)
                                putExtra("vibration", alarm.vibration)
                                putExtra("snoozeMinutes", alarm.snoozeMinutes)
                            })
                        } catch (error: Exception) {
                            dao.setEnabled(id, true)
                            Log.e(TAG, "Could not start ringing; re-arming alarm $id.", error)
                        }
                    }
                }
                GeofenceManager(context).refresh()
                if (dao.enabled().isEmpty()) {
                    context.stopService(Intent(context, LocationMonitorService::class.java))
                }
            } catch (error: Exception) {
                Log.e(TAG, "Could not process geofence transition.", error)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        private const val TAG = "GeoWakeGeofence"
    }
}
