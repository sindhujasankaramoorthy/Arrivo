package com.geowake

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.NotificationCompat

class RingingService : Service() {
    private var ringtone: Ringtone? = null

    override fun onCreate() {
        super.onCreate()
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "Location alarms", NotificationManager.IMPORTANCE_HIGH).apply {
                    setSound(null, null)
                    enableVibration(false)
                }
            )
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val alarmId = intent?.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID).orEmpty()
        val title = intent?.getStringExtra("title") ?: "You've arrived!"
        val address = intent?.getStringExtra("address") ?: "You reached your destination."
        val sound = intent?.getStringExtra("sound") ?: "default"
        val vibration = intent?.getBooleanExtra("vibration", true) ?: true
        val snoozeMinutes = intent?.getIntExtra("snoozeMinutes", 5) ?: 5

        val alarmIntent = Intent(this, AlarmActivity::class.java).apply {
            putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId)
            putExtra("title", title)
            putExtra("address", address)
            putExtra("snoozeMinutes", snoozeMinutes)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        val fullScreen = PendingIntent.getActivity(
            this, alarmId.hashCode(), alarmIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val dismiss = actionPendingIntent(AlarmActionReceiver.ACTION_STOP, alarmId)
        val snooze = actionPendingIntent(AlarmActionReceiver.ACTION_SNOOZE, alarmId)
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(address)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(fullScreen)
            .addAction(0, "Snooze", snooze)
            .addAction(0, "Dismiss", dismiss)
            .apply {
                if (Build.VERSION.SDK_INT < 34 || getSystemService(NotificationManager::class.java).canUseFullScreenIntent()) {
                    setFullScreenIntent(fullScreen, true)
                }
            }
            .build()

        startForeground(NOTIFICATION_ID, notification)
        ringtone?.stop()
        getSystemService(Vibrator::class.java)?.cancel()
        playSound(sound)
        if (vibration) startVibration()
        return START_NOT_STICKY
    }

    private fun actionPendingIntent(action: String, alarmId: String): PendingIntent {
        val intent = Intent(this, AlarmActionReceiver::class.java)
            .setAction(action)
            .setData(Uri.parse("geowake://action/$action/$alarmId"))
            .putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId)
        return PendingIntent.getBroadcast(
            this, alarmId.hashCode() xor action.hashCode(), intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun playSound(sound: String) {
        try {
            val uri = sound.takeIf { it != "default" }?.let(Uri::parse)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ringtone = RingtoneManager.getRingtone(this, uri)
            if (ringtone == null) {
                Log.e(TAG, "No ringtone is available.")
                return
            }
            if (Build.VERSION.SDK_INT >= 28) ringtone?.isLooping = true
            ringtone?.play()
        } catch (error: Exception) {
            Log.e(TAG, "Could not play the selected alarm sound.", error)
        }
    }

    private fun startVibration() {
        val vibrator = getSystemService(Vibrator::class.java) ?: return
        if (Build.VERSION.SDK_INT >= 26) {
            vibrator.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 700, 500), 0))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(longArrayOf(0, 700, 500), 0)
        }
    }

    override fun onDestroy() {
        ringtone?.stop()
        getSystemService(Vibrator::class.java)?.cancel()
        getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val CHANNEL_ID = "alarm"
        const val NOTIFICATION_ID = 42
        private const val TAG = "GeoWakeRinging"
    }
}
