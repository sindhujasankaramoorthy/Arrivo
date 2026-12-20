package com.geowake
import androidx.room.*
@Dao interface AlarmDao {
 @Query("SELECT * FROM location_alarms ORDER BY createdAt DESC") suspend fun all():List<AlarmEntity>
 @Query("SELECT * FROM location_alarms WHERE id=:id LIMIT 1") suspend fun byId(id:String):AlarmEntity?
 @Insert(onConflict=OnConflictStrategy.REPLACE) suspend fun upsert(a:AlarmEntity)
 @Query("UPDATE location_alarms SET enabled=:enabled WHERE id=:id") suspend fun setEnabled(id:String,enabled:Boolean)
 @Query("UPDATE location_alarms SET enabled=0 WHERE id=:id AND enabled=1") suspend fun claimEnabledAlarm(id:String):Int
 @Query("UPDATE location_alarms SET snoozeAt=:snoozeAt WHERE id=:id") suspend fun setSnoozeAt(id:String,snoozeAt:Long?)
 @Query("UPDATE location_alarms SET snoozeAt=NULL WHERE id=:id AND snoozeAt IS NOT NULL AND snoozeAt<=:now")
 suspend fun claimDueSnooze(id:String,now:Long):Int
 @Query("DELETE FROM location_alarms WHERE id=:id") suspend fun delete(id:String)
 @Query("SELECT * FROM location_alarms WHERE enabled=1") suspend fun enabled():List<AlarmEntity>
 @Query("SELECT * FROM location_alarms WHERE snoozeAt IS NOT NULL") suspend fun pendingSnoozes():List<AlarmEntity>
}
