package com.geowake

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class AlarmActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_STOP -> context.stopService(Intent(context, RingingService::class.java))
            ACTION_SNOOZE -> scheduleSnooze(context, intent)
            AlarmScheduler.ACTION_SNOOZE_TRIGGER -> triggerSnooze(context, intent)
        }
    }

    private fun scheduleSnooze(context: Context, intent: Intent) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                context.stopService(Intent(context, RingingService::class.java))
                val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
                    ?: throw IllegalArgumentException("Snooze action has no alarm id.")
                val alarm = GeoWakeDatabase.get(context).alarms().byId(alarmId)
                    ?: throw IllegalStateException("The alarm no longer exists.")
                AlarmScheduler.schedule(context, alarm)
            } catch (error: Exception) {
                Log.e(TAG, "Could not schedule alarm snooze.", error)
            } finally {
                pending.finish()
            }
        }
    }

    private fun triggerSnooze(context: Context, intent: Intent) {
        val pending = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID)
                    ?: throw IllegalArgumentException("Snooze trigger has no alarm id.")
                val dao = GeoWakeDatabase.get(context).alarms()
                val alarm = dao.byId(alarmId) ?: return@launch
                if (dao.claimDueSnooze(alarmId, System.currentTimeMillis()) != 1) return@launch
                ContextCompat.startForegroundService(context, Intent(context, RingingService::class.java).apply {
                    putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarm.id)
                    putExtra("title", alarm.title)
                    putExtra("address", alarm.address)
                    putExtra("sound", alarm.sound)
                    putExtra("vibration", alarm.vibration)
                    putExtra("snoozeMinutes", alarm.snoozeMinutes)
                })
            } catch (error: Exception) {
                Log.e(TAG, "Could not restart a snoozed alarm.", error)
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        const val ACTION_STOP = "com.geowake.STOP"
        const val ACTION_SNOOZE = "com.geowake.SNOOZE"
        private const val TAG = "GeoWakeAlarmAction"
    }
}
