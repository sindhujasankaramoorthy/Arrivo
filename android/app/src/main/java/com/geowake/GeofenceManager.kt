package com.geowake
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.google.android.gms.location.*
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
class GeofenceManager(private val c:Context) {
 private val client=LocationServices.getGeofencingClient(c)
 private companion object { val registrationLock = Mutex() }
 suspend fun refresh() = registrationLock.withLock {
  val alarms=GeoWakeDatabase.get(c).alarms().enabled()
  val pi=PendingIntent.getBroadcast(c,1001,Intent(c,GeofenceReceiver::class.java).setAction("com.geowake.GEOFENCE_EVENT").setData(android.net.Uri.parse("geowake://geofences")),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
  if(alarms.isNotEmpty()){
   val fine=ContextCompat.checkSelfPermission(c,Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED
   val background=Build.VERSION.SDK_INT<29||ContextCompat.checkSelfPermission(c,Manifest.permission.ACCESS_BACKGROUND_LOCATION)==PackageManager.PERMISSION_GRANTED
   if(!fine||!background)throw SecurityException("Precise and background location permissions are required to monitor alarms.")
   require(alarms.size<=100){"Android supports at most 100 monitored location alarms."}
  }
  client.removeGeofences(pi).await()
  if(alarms.isEmpty())return@withLock
  val request=GeofencingRequest.Builder().setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER).apply {
   alarms.forEach{a->addGeofence(Geofence.Builder().setRequestId(a.id).setCircularRegion(a.latitude,a.longitude,a.radius).setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER).setExpirationDuration(Geofence.NEVER_EXPIRE).build())}
  }.build()
  client.addGeofences(request,pi).await()
  Unit
 }
}
