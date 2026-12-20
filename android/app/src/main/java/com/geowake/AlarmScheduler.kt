package com.geowake

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log

object AlarmScheduler {
    suspend fun schedule(context: Context, alarm: AlarmEntity) {
        val triggerAt = System.currentTimeMillis() + alarm.snoozeMinutes * 60_000L
        GeoWakeDatabase.get(context).alarms().setSnoozeAt(alarm.id, triggerAt)
        val manager = context.getSystemService(AlarmManager::class.java)
        val pendingIntent = snoozePendingIntent(context, alarm.id)
        try {
            if (Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            } else {
                Log.w(TAG, "Exact alarm access is unavailable; scheduling an inexact snooze.")
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            }
        } catch (error: SecurityException) {
            Log.e(TAG, "Exact snooze scheduling failed; using an inexact alarm.", error)
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
        }
    }

    fun cancel(context: Context, alarmId: String) {
        context.getSystemService(AlarmManager::class.java).cancel(snoozePendingIntent(context, alarmId))
    }

    fun snoozePendingIntent(context: Context, alarmId: String): PendingIntent {
        val intent = Intent(context, AlarmActionReceiver::class.java)
            .setAction(ACTION_SNOOZE_TRIGGER)
            .setData(Uri.parse("geowake://snooze/$alarmId"))
            .putExtra(EXTRA_ALARM_ID, alarmId)
        return PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun restore(context: Context, alarm: AlarmEntity) {
        val triggerAt = alarm.snoozeAt ?: return
        if (triggerAt <= System.currentTimeMillis()) {
            snoozePendingIntent(context, alarm.id).send()
            return
        }
        val manager = context.getSystemService(AlarmManager::class.java)
        val pendingIntent = snoozePendingIntent(context, alarm.id)
        try {
            if (Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            } else {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
            }
        } catch (error: SecurityException) {
            Log.e(TAG, "Could not restore exact snooze; restoring it as inexact.", error)
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pendingIntent)
        }
    }

    const val EXTRA_ALARM_ID = "alarmId"
    const val ACTION_SNOOZE_TRIGGER = "com.geowake.SNOOZE_TRIGGER"
    private const val TAG = "GeoWakeAlarmScheduler"
}
