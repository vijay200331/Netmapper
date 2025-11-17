# Google Maps API Key Setup

To enable Google Maps in your Signal Strength app, follow these steps:

## Step 1: Get Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - Maps SDK for Android
   - Maps SDK for iOS
4. Go to "Credentials" → "Create credentials" → "API key"
5. Copy your API key

## Step 2: Add API Key to Your App

1. Open `app.json` in your project
2. Replace `YOUR_GOOGLE_MAPS_API_KEY_HERE` with your actual API key in both places:
   - `expo.android.config.googleMaps.apiKey`
   - `expo.ios.config.googleMapsApiKey`

## Step 3: Secure Your API Key (Recommended)

1. In Google Cloud Console, click on your API key
2. Under "Application restrictions", select "Android apps"
3. Add your package name: `com.prathameshlohar.NetworkSignalApp`
4. Get your SHA-1 fingerprint:
   ```bash
   cd android/app
   keytool -list -v -keystore debug.keystore -alias androiddebugkey -storepass android -keypass android
   ```
5. Add the SHA-1 fingerprint to your API key restrictions

## Step 4: Rebuild Your App

After adding the API key:
```bash
npx expo run:android
```

## Alternative: Use Default Maps

The app is configured to work with default maps if Google Maps fails. You can use it without an API key, but Google Maps provides better features and performance.

## Current Status

✅ Real cellular data collection (Jio 3G network detected)
✅ Location services working  
✅ Signal strength simulation with network-based adjustments
⚠️ Google Maps API key needed for optimal map experience

Your app is fully functional - just add the API key when ready for production!