package com.geowake

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class AlarmActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (android.os.Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        )
        val alarmId = intent.getStringExtra(AlarmScheduler.EXTRA_ALARM_ID).orEmpty()
        val snoozeMinutes = intent.getIntExtra("snoozeMinutes", 5)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(32, 48, 32, 48)
            setBackgroundColor(Color.rgb(25, 24, 42))
        }
        content.addView(TextView(this).apply {
            setText(R.string.arrived)
            textSize = 14f
            setTextColor(Color.rgb(192, 185, 255))
            gravity = Gravity.CENTER
        })
        content.addView(TextView(this).apply {
            text = intent.getStringExtra("title") ?: "Destination"
            textSize = 30f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            setPadding(0, 14, 0, 8)
        })
        content.addView(TextView(this).apply {
            text = intent.getStringExtra("address") ?: ""
            textSize = 16f
            setTextColor(Color.LTGRAY)
            gravity = Gravity.CENTER
        })
        content.addView(Button(this).apply {
            text = getString(R.string.snooze_minutes, snoozeMinutes)
            setOnClickListener {
                sendAlarmAction(AlarmActionReceiver.ACTION_SNOOZE, alarmId)
                finish()
            }
        }, buttonLayout())
        content.addView(Button(this).apply {
            setText(R.string.dismiss)
            setOnClickListener {
                sendAlarmAction(AlarmActionReceiver.ACTION_STOP, alarmId)
                finish()
            }
        }, buttonLayout())
        setContentView(content)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        recreate()
    }

    private fun buttonLayout() = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply {
        topMargin = 20
    }

    private fun sendAlarmAction(action: String, alarmId: String) {
        sendBroadcast(Intent(this, AlarmActionReceiver::class.java).apply {
            this.action = action
            putExtra(AlarmScheduler.EXTRA_ALARM_ID, alarmId)
        })
    }
}
