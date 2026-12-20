# Arrivo – Your Destination, Your Alarm. 🚀

<p align="center">
  <strong>Travel. Relax. Arrive on time.</strong>
</p>

<p align="center">
  A location-based alarm for Android that wakes you up as you approach your destination.
</p>

---

## 💡 The Story Behind Arrivo

On long journeys, I’d get sleepy, close my eyes for a few minutes, then reach for my phone to check where I was. I kept asking myself the same question. **What if I fall asleep and miss my stop?**

I could set a timer, but I’d still have to guess how long the journey would take. If the train ran late, I’d wake up early and start checking the map all over again.

That got me thinking.

*What if I could set an alarm for a place?*

That’s how **Arrivo** started. I wanted to pick my station on a map, choose how close I wanted to be when the alarm rang, and put my phone away.

## ✨ Features

- 📍 **Destination alarms** — Pick a station, bus stop, college or any other point on the map.
- 🔎 **Place and coordinate search** — Search by name or enter decimal latitude and longitude.
- 📏 **Arrival radius** — Choose 100, 200, 300, 500 or 1,000 metres and see the area around your pin.
- 🧭 **Distance display** — Check the straight-line distance to active destinations. The home screen refreshes it about every 30 seconds while visible.
- 🔔 **Sound and vibration** — Pick an alarm sound and turn vibration on or off.
- 😴 **Snooze and dismiss** — Snooze for 5, 10 or 15 minutes, or dismiss the alert.
- 🔄 **Saved alarms** — Create, edit, pause, resume and delete alarms.
- 📱 **Background monitoring** — Android geofencing watches for entry into the selected area.
- 🗺️ **Maps without billing** — Use OpenStreetMap and Android address search without API keys, a payment method or a subscription.

## 📱 How It Works

Imagine you’re travelling by train. You select your station, choose a **300-metre radius** and enable sound and vibration. Arrivo draws a circle around the station and registers that area with Android as a *geofence*.

When Android detects that your phone has entered the circle, it tells Arrivo to ring. The 300 metres are measured in a straight line from the pin. A bend in the tracks can bring you inside the circle before you reach the platform.

## 📖 Using Arrivo

### Set your first alarm

1. Open Arrivo on a phone running Android 7.0 or newer with Google Play services. Turn on device location.
2. Grant precise location and notification permissions when prompted. In Android’s location settings for Arrivo, select **Allow all the time** if available so monitoring can continue in the background.
3. Tap **+**. Tap the map, search for a place by name, or enter coordinates such as `13.0827, 80.2707` and press **Search**.
4. Check the pin, name the alarm and choose your arrival radius.
5. Select a sound, vibration preference and snooze duration. Save the alarm.

**Already inside the circle?** Your alarm may ring immediately after saving. For a regular trip, enable it while you’re still outside the radius.

### Manage your alarms

Tap a saved alarm to edit it, use its switch to pause or resume it, or tap the trash icon to delete it.

**Alarms are one-shot.** After an alarm rings, it stays in your list. Switch it back on before your next journey.

**Snooze** schedules another alert after your chosen interval. Android may delay it if exact alarm access is unavailable. **Dismiss** stops the current alert.

## 🧪 Testing & Reliability

Location accuracy, background permissions, battery restrictions and Google Play services can affect when an alarm rings. Force-stopping Arrivo interrupts monitoring. Reopen the app and check your alarms after a force-stop or permission change.

| Device test | Status |
| --- | --- |
| Launch, map loading and destination selection | Verified on v1.1.1 |
| Sound and vibration when already inside the radius | Verified on v1.1.1 |
| Install and repeat the checks under the new v1.2.0 package | Pending |
| Approach from outside the radius with the screen locked | Pending |
| Snooze, dismiss, reboot recovery and battery saver | Pending |

### Try a short journey first

1. Start at least 1 km from the destination and set a 300-metre alarm.
2. Put Arrivo in the background and lock your phone.
3. Travel towards the destination. Record when you cross the boundary and when the alarm rings.
4. Try **Snooze**, wait for the next alert, then tap **Dismiss**.

Use the [release checklist](RELEASE_CHECKLIST.md) to record results before relying on Arrivo for a daily commute.

## 🗺️ Maps & Privacy

- **Map tiles** — Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Arrivo uses osmdroid to display and cache tiles. Viewing new areas requires internet access and sends requests for those areas to the tile server. See the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
- **Address search** — Submitted place names go to [Android Geocoder](https://developer.android.com/reference/android/location/Geocoder). Availability and results vary by device and provider. If search fails, tap the map or enter coordinates.
- **Local storage** — Arrivo parses coordinates locally and saves alarms in a Room database on your phone. Google Play services handles background geofencing independently of address search.

## 🛠️ Tech Stack

| Component | Technology |
| --- | --- |
| Mobile interface | React Native and TypeScript |
| Native Android integration | Kotlin |
| Maps | OpenStreetMap and osmdroid |
| Address search | Android Geocoder |
| Location and arrival detection | Fused Location Provider and Geofencing API |
| Local storage | Room |
| Alerts and snooze | Android foreground service, ringtone, vibration and AlarmManager |
| Build and package management | Gradle and npm |

### Architecture

The React Native screens handle destination selection and alarm settings. The alarm list view model loads saved alarms and refreshes distances through a repository. A [TypeScript bridge](src/native/Arrivo.ts) connects the interface to the [Kotlin module](android/app/src/main/java/com/arrivo/ArrivoModule.kt).

When you save an active alarm, Kotlin stores it in Room and registers a geofence. The geofence receiver handles arrival events and starts the ringing service. A separate receiver handles snooze and dismissal.

## 🚀 Getting Started

### Requirements

- Node.js 18 or newer and npm
- JDK 17
- Android SDK Platform 36, Build Tools 35 and Platform Tools
- Android Studio or a compatible development environment
- An Android phone with USB debugging enabled or an emulator with Google Play services

### 1. Clone the repository and install dependencies

```powershell
git clone https://github.com/sindhujasankaramoorthy/Arrivo.git
Set-Location Arrivo
npm ci
```

### 2. Configure Android

Set `JAVA_HOME` to your JDK 17 directory. Set `ANDROID_HOME` to your Android SDK directory or specify the SDK path in `android/local.properties`. Replace `YourName` with your Windows username.

```properties
sdk.dir=C:/Users/YourName/AppData/Local/Android/Sdk
```

### 3. Start Metro

From the project root, run the following command and leave the terminal open.

```powershell
npm start
```

### 4. Launch the Android app

Connect your phone or start the emulator. Open a second terminal in the project root and run the following command.

```powershell
npm run android
```

## 🔍 Project Structure

```text
Arrivo/
├── android/app/src/
│   ├── main/java/com/arrivo/
│   │   ├── ArrivoModule.kt
│   │   ├── ArrivoDatabase.kt
│   │   ├── DestinationMapManager.kt
│   │   ├── GeofenceManager.kt
│   │   ├── GeofenceReceiver.kt
│   │   ├── RingingService.kt
│   │   ├── AlarmScheduler.kt
│   │   └── BootReceiver.kt
│   └── test/java/com/arrivo/DistanceCalculatorTest.kt
├── src/
│   ├── components/AlarmCard.tsx
│   ├── domain/alarm.ts
│   ├── native/Arrivo.ts
│   ├── repositories/AlarmRepository.ts
│   ├── screens/
│   │   ├── HomeScreen.tsx
│   │   └── CreateAlarmScreen.tsx
│   ├── services/places.ts
│   └── viewmodels/useAlarmListViewModel.ts
├── tests/
│   ├── alarm.test.cjs
│   └── places.test.cjs
├── RELEASE_CHECKLIST.md
├── package.json
└── README.md
```

## ⚙️ Development & Build Commands

Run the JavaScript checks from the project root in PowerShell.

```powershell
npm run typecheck
npm run lint
npm test
```

For Android, switch to the `android` directory once. The Gradle wrapper is included.

```powershell
Set-Location android
.\gradlew.bat :app:testDebugUnitTest
.\gradlew.bat :app:lintRelease
.\gradlew.bat :app:assembleDebug
.\gradlew.bat :app:assembleRelease
.\gradlew.bat :app:bundleRelease
```

### Build outputs

| Build | Path from the project root |
| --- | --- |
| Debug APK for Metro | `android/app/build/outputs/apk/debug/app-debug.apk` |
| Unsigned release APK | `android/app/build/outputs/apk/release/app-release-unsigned.apk` |
| Android App Bundle | `android/app/build/outputs/bundle/release/app-release.aab` |

Sign the release APK before installation. An in-place update requires the same application ID and signing certificate as the installed app. Local test builds in `artifacts/` are excluded from version control.

## 📦 Version Information

**Arrivo v1.2.0** introduces the Arrivo name and Android application ID `com.arrivo`. It retains the OpenStreetMap integration, Android address search and manual coordinate entry available in v1.1.1.

### Upgrading from v1.1.1

Android installs v1.2.0 as a separate app. Saved alarms and permissions don’t transfer automatically. Grant permissions in Arrivo, recreate your alarms and pause any duplicates in the previous app.

## 🔮 Future Improvements

- Group saved destinations into journeys.
- Measure battery use on long trips and improve background monitoring.
- Test screen-locked arrivals on more phones and routes.

## ❤️ Why I Built This

I started Arrivo because I wanted to take a nap on a long journey without checking my phone every few minutes. Building it taught me how React Native, Kotlin, maps and Android’s background services work together.

The moment I’m building towards is simple. I want to close my eyes on the train and wake up to my alarm as my station approaches. I hope Arrivo gives other travellers that same chance to rest.

---

<p align="center">
  <strong>Arrivo – Your destination is approaching. We've got you covered. ❤️</strong>
</p>
