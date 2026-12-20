package com.geowake
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
class GeoWakePackage:ReactPackage {
 override fun createNativeModules(c:ReactApplicationContext):List<NativeModule> = listOf(GeoWakeModule(c))
 override fun createViewManagers(c:ReactApplicationContext):List<ViewManager<*,*>> = listOf(DestinationMapManager())
}
