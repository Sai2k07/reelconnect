# REELCONNECT — Android & iPhone Build Guide

Your project is configured with **Capacitor 8** for full-screen Android and iPhone apps (no browser address bar and no preview cookie-check screen).

- **App Name:** `REELCONNECT`
- **Package / Bundle ID:** `com.reelconnect.app`
- **Privacy Policy URL (after publishing web app):** `https://<your-published-domain>/privacy.html` (or `https://<your-published-domain>/#/privacy`)

---

## Before You Sign In Inside the Mobile App

Inside installed Android and iPhone apps, **Email & Password** sign-in is enabled. Make sure **Email/Password** is turned on in Firebase Console:
`Authentication → Sign-in method → Email/Password → Enable`

*(Note: Standard web Google Sign-In popups are blocked by Google inside embedded mobile app views, so Google Sign-In remains available in the web version while Email & Password is used in the installed app.)*

---

## 1. Download Your Android APK (Automatic via GitHub)

1. Push/sync this project to a **GitHub** repository (`main` branch).
2. Open your repository on GitHub and click the **Actions** tab.
3. Click the **Build Android APK & Play Store AAB** workflow (it runs automatically on every push to `main`, or click **Run workflow** manually).
4. Once the run shows a green checkmark (~3–5 minutes), scroll to **Artifacts** at the bottom and download **`REELCONNECT-android-apk`**.
5. Unzip it to get **`REELCONNECT.apk`**, transfer it to your Android phone, and install it (allow *Install unknown apps* when prompted).

---

## 2. Create a Signed Bundle for Google Play Store (Optional)

The same workflow also generates **`REELCONNECT-playstore.aab`**. To sign it for Google Play upload:

1. Generate a release keystore once on any computer with Java installed:
   ```bash
   keytool -genkey -v -keystore reelconnect-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias reelconnect
   ```
   *(Keep this `.jks` file and passwords backed up safely—never commit it to GitHub.)*
2. Convert the keystore to base64:
   ```bash
   base64 -w 0 reelconnect-release.jks
   ```
3. In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add these 4 secrets:
   - `ANDROID_KEYSTORE_BASE64` — the base64 text from step 2
   - `ANDROID_KEYSTORE_PASSWORD` — your keystore password
   - `ANDROID_KEY_ALIAS` — e.g. `reelconnect`
   - `ANDROID_KEY_PASSWORD` — your key password
4. Re-run **Build Android APK & Play Store AAB** and download **`REELCONNECT-playstore-aab`**, then upload the `.aab` in Google Play Console.

*(Before uploading a new version to Google Play, increment `versionCode` and `versionName` inside `android/app/build.gradle`.)*

---

## 3. Build & Publish for iPhone (Apple App Store)

Apple requires an **Apple Developer Program** account and Xcode on macOS to sign and upload an iPhone app:

- **Verify the build on GitHub (no Mac needed):** Go to **Actions → Build iOS App (Verification) → Run workflow**.
- **Archive & submit to TestFlight / App Store Connect (on a Mac):**
  ```bash
  npm install
  npm run build
  npx cap sync ios
  npx cap open ios
  ```
  In Xcode, select your Apple Developer **Team** under *Signing & Capabilities*, choose **Any iOS Device (arm64)**, and click **Product → Archive → Distribute App**.
