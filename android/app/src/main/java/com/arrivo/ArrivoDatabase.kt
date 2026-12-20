package com.arrivo
import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
@Database(entities=[AlarmEntity::class],version=2,exportSchema=true)
abstract class ArrivoDatabase:RoomDatabase(){
 abstract fun alarms():AlarmDao
 companion object { @Volatile private var INSTANCE:ArrivoDatabase?=null
  fun get(c:Context)=INSTANCE?: synchronized(this){INSTANCE?:Room.databaseBuilder(c.applicationContext,ArrivoDatabase::class.java,"arrivo.db").addMigrations(MIGRATION_1_2).build().also{INSTANCE=it}}
  private val MIGRATION_1_2=object:Migration(1,2){
   override fun migrate(database:SupportSQLiteDatabase){database.execSQL("ALTER TABLE location_alarms ADD COLUMN snoozeAt INTEGER")}
  }
 }
}
