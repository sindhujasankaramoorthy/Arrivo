package com.geowake
import android.app.*
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.android.gms.location.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
class LocationMonitorService:Service(){
 private val scope=CoroutineScope(SupervisorJob()+Dispatchers.IO)
 override fun onCreate(){super.onCreate();createChannel();startForeground(41,NotificationCompat.Builder(this,"monitor").setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle("GeoWake is monitoring").setContentText("Watching your saved destinations").setOngoing(true).build())}
 override fun onStartCommand(i:Intent?,flags:Int,startId:Int):Int {
  scope.launch {try{GeofenceManager(this@LocationMonitorService).refresh()}catch(e:Exception){Log.e(TAG,"Could not refresh geofences.",e)}}
  return START_STICKY
 }
 private fun createChannel(){if(Build.VERSION.SDK_INT>=26)getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("monitor","Location monitoring",NotificationManager.IMPORTANCE_LOW))}
 override fun onDestroy(){scope.cancel();super.onDestroy()}
 override fun onBind(i:Intent?):IBinder?=null
 companion object{private const val TAG="GeoWakeMonitor"}
}
