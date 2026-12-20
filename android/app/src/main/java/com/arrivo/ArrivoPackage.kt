package com.arrivo
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager
class ArrivoPackage:ReactPackage {
 override fun createNativeModules(c:ReactApplicationContext):List<NativeModule> = listOf(ArrivoModule(c))
 override fun createViewManagers(c:ReactApplicationContext):List<ViewManager<*,*>> = listOf(DestinationMapManager())
}
