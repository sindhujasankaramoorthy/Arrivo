package com.geowake
import androidx.room.Entity
import androidx.room.PrimaryKey
@Entity(tableName="location_alarms")
data class AlarmEntity(
 @PrimaryKey val id:String,
 val title:String,
 val address:String,
 val latitude:Double,
 val longitude:Double,
 val radius:Float,
 val enabled:Boolean,
 val sound:String,
 val vibration:Boolean,
 val snoozeMinutes:Int,
 val createdAt:Long,
 val snoozeAt:Long?=null
)
