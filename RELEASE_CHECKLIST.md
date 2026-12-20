# Arrivo release checklist

Use a single release candidate for final device testing. Record the build, phone model, Android version, date and observed results. Recheck affected items after changes.

## Engineering

- [x] Run npm test. All 23 alarm and mocked Android address search tests passed.
- [x] Run npm run typecheck and npm run lint.
- [x] Generate React Native autolinking data and verify the CLI detects react-native-svg.
- [x] Run Gradle :app:testDebugUnitTest and :app:assembleDebug. All four native distance tests passed and the debug APK was generated.
- [x] Build the release APK and unsigned Android App Bundle. Confirm the embedded JavaScript bundle and Hermes library.
- [x] Sign artifacts/Arrivo-test.apk with the local debug certificate and verify v2 and v3 APK signatures.
- [x] Run :app:lintRelease. The report has 0 errors and 10 warnings. A scoped ProtectedPermissions exception covers only SCHEDULE_EXACT_ALARM, which requires [user-granted access](https://developer.android.com/develop/background-work/services/alarms).
- [ ] Review remaining lint warnings and align the Gradle plugin with compile SDK 36.
- [ ] Test Android address search, numeric coordinates and OpenStreetMap pin selection on a phone.
- [ ] Sign the distribution bundle with the owner's upload key.

## Phone test for v1.2.0

- [ ] Install Arrivo, grant permissions and verify the map, alarm sound and vibration.

## Previous phone test for v1.1.1

Confirmed by the user on a physical phone.

- [x] Install and launch the previous build.
- [x] Load the map and select a destination.
- [x] Hear the alarm and feel vibration.
- [ ] Verify an automatic alert on entering the radius with the screen locked.
- [ ] Snooze the alert, confirm it rings again, then dismiss it.

## Functional verification

- [ ] Install on a physical device with Google Play services. Verify cold launch, permission denial, settings recovery, map search and manual pin selection.
- [ ] Create, edit, pause, resume and delete alarms. Confirm saved state after relaunch and upgrade.
- [ ] Compare remaining distance with known coordinates. Test network loss and disabled location.
- [ ] Follow the physical device checklist in README.md. Log entry and ring times, duplicate or missed alarms, sound, vibration and snooze behavior.
- [ ] Repeat after reboot, with the screen locked and with battery saver on. Verify monitoring stops after the final alarm.
- [ ] Check overlapping destinations, cancelled snoozes and repeated broadcasts. Verify no unintended alerts.
- [ ] Measure battery use over a representative trip and compare against an idle baseline.

## Distribution

- [ ] Review tile service capacity and OpenStreetMap attribution before wider distribution.
- [ ] Review background location disclosure, data handling, permission declarations and privacy policy.
- [ ] Smoke test the signed release build with Metro disconnected. Record crash and accessibility checks before distribution.

## Device test record

Use one row per run. Leave personal addresses and precise coordinates out of shared reports.

| Build | Device and OS | Scenario | Radius | Entry time | Ring time | Alerts | Result and notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| | | Screen locked | | | | | |
| | | Battery saver | | | | | |
| | | After restart and unlock | | | | | |
| | | Paused or deleted | | | | | |
| | | Snoozed | | | | | |
| | | Overlapping destinations | | | | | |

