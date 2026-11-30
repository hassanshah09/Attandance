# MarkIt Campus Attendance — Kotlin & Jetpack Compose Android App

Native Android mobile app (Kotlin + Jetpack Compose + Material 3) pre-wired to your live MarkIt server (`https://ais-pre-25j2bgxog4xvjglfjiacdd-914463891408.asia-southeast1.run.app`) and Cloud Firestore database (`ai-studio-fe740588-d941-4f8a-8dcf-9b685892b1c9`).

## Run Directly on Your Mobile Phone (USB Debugging)
1. Download or copy the `/mobile-android-kotlin` folder onto your computer (you can also download it as a ZIP directly from your live MarkIt web portal).
2. Enable **Developer Options → USB Debugging** on your Android phone and connect via USB cable.
3. Open `/mobile-android-kotlin` in **Android Studio (Ladybug / Meerkat or newer)**.
4. Wait for Gradle Sync, select your connected Android phone in the top device bar, and press **Run ▶**.
   - **Zero blocker to debug**: `google-services.json` is optional for immediate USB debugging—live WebSocket cross-device sync, Admin `Attendance Done` & Teacher `Attendance Reminder` Android notifications, per-day attendance, and Excel CSV Share Sheet all work immediately over HTTPS/WSS.
   - To also enable background **Firebase Cloud Messaging (FCM)** when the app is closed, register Android package `com.markit.campus` in Firebase Console project `gen-lang-client-0260195252` and drop `google-services.json` into `mobile-android-kotlin/app/`.
