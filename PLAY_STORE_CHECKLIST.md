# Google Play Store Android App Bundle (`.aab`) Guide

**Hades Time Arena** is configured as a standalone native Android Capacitor project (`android/`, package ID `com.tehzuh.hadestimearena`) with offline-bundled fonts and assets, immersive edge-to-edge fullscreen gameplay, native Android haptics, hardware back-button pause handling, wake lock, touch controls, and Bluetooth/USB gamepad support.

---

## Option 1: Build the `.aab` in the Cloud via GitHub Actions (No Android Studio Required)

A ready-to-run workflow is included at `.github/workflows/build-android-aab.yml`.

1. Push this project to a GitHub repository.
2. *(Recommended for Play Store upload)* Generate a Google Play upload keystore once on any machine with JDK:
   ```bash
   keytool -genkey -v -keystore upload-keystore.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias hades-upload
   base64 -w 0 upload-keystore.jks > keystore.b64
   ```
   Add these four **Repository Secrets** in GitHub (**Settings → Secrets and variables → Actions**):
   - `ANDROID_KEYSTORE_BASE64` — contents of `keystore.b64`
   - `ANDROID_KEYSTORE_PASSWORD` — keystore password
   - `ANDROID_KEY_ALIAS` — `hades-upload`
   - `ANDROID_KEY_PASSWORD` — key password
3. Open the **Actions** tab → **Build Android App Bundle (.aab)** → **Run workflow**.
4. Download the `hades-time-arena-aab` artifact (`app-release.aab`) and upload it directly to **Google Play Console**.

---

## Option 2: Build the Signed `.aab` Locally (Android Studio or CLI)

### Prerequisites
- Node.js 20+
- JDK 21 and Android Studio (with Android SDK Platform 36)

### 1. Create Your Upload Keystore (First Release Only)
```bash
keytool -genkey -v -keystore upload-keystore.jks \
  -keyalg RSA -keysize 2048 -validity 10000 -alias hades-upload
```
Copy `android/keystore.properties.example` to `android/keystore.properties` and enter your keystore path, alias, and passwords (never commit `.jks` or `keystore.properties`).

### 2. Build the Signed `.aab`
```bash
npm run android:bundle
```
This builds the web app, syncs it into `android/`, compiles `bundleRelease`, verifies the signature, and saves the upload-ready bundle to:
- `release/hades-time-arena-v1.0.0-release.aab`
- `android/app/build/outputs/bundle/release/app-release.aab`

*(Or open in Android Studio via `npm run android:sync && npm run android:open`, then choose **Build → Generate Signed App Bundle or APK → Android App Bundle**.)*

---

## Upload to Google Play Console

1. Open [Google Play Console](https://play.google.com/console) → **Create app** (or select your app).
2. Go to **Test and release → Testing → Internal testing** (or **Production**) → **Create new release**.
3. Enable **Play App Signing** (default for new apps) and upload your signed `.aab`.
4. For future updates, increment `versionCode` and `versionName` in `android/app/build.gradle`.

---

## Google Play Listing & Compliance Summary
- **App Name**: `Hades Time Arena`
- **Package ID**: `com.tehzuh.hadestimearena`
- **Version**: `1.0.0` (`versionCode 1`)
- **Target / Compile SDK**: API 36 (Android 16) · **Min SDK**: API 24 (Android 7.0)
- **Category**: Games → Action
- **Permissions**: `INTERNET`, `VIBRATE` (no sensitive runtime permissions)
- **Device Support**: Phones, tablets, foldables, Chromebooks, and gamepads (`touchscreen` and `gamepad` marked optional)
- **Privacy Policy**: Bundled at `public/privacy.html` (host or link `/privacy.html` in Play Console)
- **Data Safety**: Collects no personal data, analytics, or tracking; all progress is stored locally on-device.
