# GeoWake

[Release checklist](RELEASE_CHECKLIST.md)

GeoWake is an Android location alarm app built with React Native and TypeScript, with a Kotlin location/alarm layer. Users can save one-shot destination alarms, pause or resume them, edit settings, and delete them. A geofence entry starts a foreground alarm with the selected ringtone and vibration; snooze is scheduled through `AlarmManager`.

## Architecture

- **UI:** React Native screens and reusable components in `src/`.
- **View model:** `useAlarmListViewModel` owns alarm list, refresh and distance state.
- **Repository:** `src/repositories/AlarmRepository.ts` isolates the UI from the native bridge.
- **Native boundary:** `GeoWakeModule` validates calls and coordinates persistence, permission state and monitoring.
- **Data:** Room entity/DAO/database (`AlarmEntity`, `AlarmDao`, `GeoWakeDatabase`) with a version 1-to-2 migration.
- **Location and alarm services:** Fused Location Provider for current position/distance, Geofencing API for background arrival detection, and Kotlin receivers/services for geofence events, boot recovery, ringing, and snooze.

Alarms are one-shot: entering the destination radius disables the active geofence and starts ringing. The saved alarm remains available to edit or resume.

## Requirements

- Node.js 18+ and npm
- JDK 17
- Android Studio and Android SDK Platform 36, Build Tools 35, and platform-tools
- Android device or emulator with Google Play Services; a physical device is required for release validation
- Google Cloud project with billing enabled

The Gradle 8.13 wrapper is included. `android/local.properties` and API keys are intentionally not committed.

## Google API configuration

1. Enable **Maps SDK for Android** and **Places API** in Google Cloud Console.
2. Create an Android-restricted Maps key for package `com.geowake`, using the SHA-1 fingerprint of the signing key used to build the app.
3. Configure a separate Places web-service key. The current Places requests are made directly from the app; an API key embedded in an APK can be extracted. For production, put Places Autocomplete and Place Details behind an authenticated backend/proxy with quotas and abuse controls. Do not ship an unrestricted key.
4. Create `android/local.properties` (do not commit it):

```properties
sdk.dir=C\:\\Users\\YOUR_USER\\AppData\\Local\\Android\\Sdk
GOOGLE_MAPS_API_KEY=your_android_maps_key
GOOGLE_PLACES_API_KEY=your_places_key
```

The Maps key is inserted in the manifest and the Places key in generated `BuildConfig`. Keep local keys out of source control and rotate keys that have been exposed.

## Install, check, and run

```powershell
npm ci
npm run typecheck
npm run lint
cd android
.\gradlew.bat :app:testDebugUnitTest
.\gradlew.bat assembleDebug
cd ..
npm run android
```

For Metro-based development, run `npm start` in a separate terminal before launching the Android app. Android Studio can also open the `android` directory and install missing SDK components.

## Permission setup

GeoWake requests foreground precise/coarse location and notifications through Android's runtime permission UI. Before enabling a location alarm, the user must also grant **Allow all the time** for location in Android App Info. Android requires this background-location choice to be a separate, user-visible step; GeoWake links to app settings and does not silently request it.

- Enable device Location and grant **Precise location**.
- Grant **Allow all the time** in App Info. The exact wording and flow varies by Android release; Android 11+ commonly requires changing this in settings.
- Allow notifications on Android 13+ so monitoring and alarm notifications are visible.
- On Android 12+, grant **Alarms & reminders / exact alarms** if offered. Snooze uses an exact idle-allowed alarm when permitted and falls back to an inexact idle-allowed alarm otherwise; Android can delay that fallback.
- Battery optimization is optional. GeoWake opens Android's battery optimization settings, where users may choose to exempt the app. OEM auto-start and background restrictions vary. Do not tell users to disable system protections globally.

If a permission is revoked, active alarms cannot be reliably monitored until it is restored. The app displays setup prompts and refreshes permission state when resumed.

## Behavior and reliability boundaries

- Android allows up to 100 active geofences per app; GeoWake rejects an enabled alarm beyond that limit.
- Radius choices are 100–1,000 metres. Location accuracy, radio conditions, Google Play Services, network availability, device movement, and OS/OEM power management affect delivery.
- Android geofences are not exact timers. Entry may be delayed, especially under Doze, battery saver, or aggressive OEM background limits. They cannot guarantee an alert at a precise distance or second.
- The Home screen refreshes distance estimates approximately every 30 seconds while visible, using balanced-power Fused Location Provider updates. This is informational; geofence delivery is the background trigger.
- Snooze state is persisted in Room and restored after reboot. Exact delivery depends on the system's exact-alarm permission; otherwise Android may delay the snooze.
- A reboot or app update triggers a best-effort re-registration of enabled geofences. If Android blocks the location foreground service, or required permissions are missing, recovery is logged and monitoring must be checked after opening the app.
- Force-stopping the app in Android settings prevents its receivers/services from running until the user opens it again.
- Selected sounds use the system ringtone picker. Alarm playback follows the device's alarm volume and sound settings.

## Tests and device validation

The local unit tests cover the distance calculator. Run them with `.\gradlew.bat :app:testDebugUnitTest`. TypeScript and lint checks are run with the npm scripts above.

Before release, run this manual matrix on real devices across supported Android versions and at least one device with aggressive OEM battery management:

1. Grant/deny precise, background, and notification permissions; verify setup prompts and behavior after revoking them.
2. Create an alarm, pause/resume it, edit its destination/radius/sound/vibration/snooze, and delete it.
3. Lock the screen and background the app; enter a test geofence and verify one alarm notification, full-screen behavior where permitted, ringtone, vibration, and duplicate-event protection.
4. Snooze and dismiss from both the alarm screen and notification; repeat with exact-alarm access allowed and denied.
5. Reboot with enabled alarms and a pending snooze; verify recovery after unlock.
6. Repeat with battery saver, no network, poor location accuracy, and Google Play Services unavailable or updated. Record device model, Android version, permissions, and observed delivery delay.

**Real-device background testing has not been performed in this workspace.** Do not treat geofence/reboot behavior as release-verified until the matrix passes on supported devices.

## Release and privacy checklist

- Use release signing and separate, restricted API keys. Prefer a backend proxy for Places calls.
- Test upgrades from the previous Room schema and keep migration tests/data backups appropriate to release policy.
- Complete Play Console background-location justification, notification/full-screen intent declarations, privacy policy, and Data safety disclosures.
- Explain the need for background location in context, collect only location needed for destination monitoring, and provide pause/delete controls.
- Review current dependency advisories; the existing React Native 0.76 dependency tree includes transitive advisories that require a coordinated framework/toolchain upgrade rather than an automatic breaking upgrade.

## Local verification

Run `npm test`, `npm run typecheck` and `npm run lint`. From android, run `gradlew.bat :app:testDebugUnitTest` on Windows.

## Physical device checklist

Record phone model, Android version, battery settings, permissions, test time, entry time, alert time and missed or duplicate alerts for each run.

1. Enable precise and background location and notifications. Set a 300 m alarm while outside the radius.
2. Lock the screen and enter the area on foot. Check for one alarm, selected sound, vibration and a disabled alarm after dismissal.
3. Repeat with the app swiped away, then after reboot and unlock. Re-enable the alarm outside the radius before each run.
4. Snooze an alert and record the actual delay with exact alarms allowed and denied.
5. Pause or delete an alarm outside the radius and confirm that entering does not ring. Repeat with battery saver enabled and an active alarm to measure delays.

## Key configuration

GOOGLE_MAPS_API_KEY and GOOGLE_PLACES_API_KEY environment variables take precedence over android/local.properties. Keep credentials out of source control. Both keys are packaged in the Android application. For a private Places credential, move the web service requests to an authenticated backend before distribution.

## Testing without Google keys

When the Maps key is absent, the alarm editor accepts decimal latitude and longitude. Enter a pair such as `13.0827, 80.2707`, tap **Use coordinates**, choose a radius and save. Place search appears only when a Places key is configured. Background detection still requires Google Play services and location permissions. Rebuild after configuring the keys.

## Release verification

Run the following from the Android directory with JDK 17 and ANDROID_HOME configured.

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug
.\gradlew.bat :app:assembleRelease :app:bundleRelease :app:lintRelease
```

The debug APK expects Metro. The release variant includes the JavaScript bundle. Distribution requires a separately configured upload key. Keep signing credentials outside the repository.
