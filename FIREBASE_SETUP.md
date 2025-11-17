# Firebase Setup Guide for Network Signal App

## 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter project name: `network-signal-app` (or your preferred name)
4. Enable Google Analytics (optional)
5. Choose your Analytics account or create new one
6. Click "Create project"

## 2. Enable Firestore Database

1. In your Firebase project, go to "Firestore Database"
2. Click "Create database"
3. Start in "Test mode" for development (you can secure it later)
4. Choose a location for your database (closest to your users)
5. Click "Done"

## 3. Add Web App to Firebase Project

1. In your Firebase project overview, click the "Web" icon (</>) 
2. Enter app nickname: `network-signal-web-app`
3. Don't check "Set up Firebase Hosting" (not needed)
4. Click "Register app"
5. Copy the Firebase configuration object

## 4. Update Firebase Configuration

Replace the configuration in `config/firebase.js` with your actual values:

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-actual-project-id", 
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

## 5. Set Firestore Security Rules (Development)

In Firebase Console > Firestore Database > Rules, use this for development:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

**Note**: This is for development only. For production, implement proper security rules.

## 6. Test the Database Connection

1. Run your app: `npx expo start`
2. Try collecting signal data on the user interface
3. Check Firebase Console > Firestore Database to see if data appears
4. Try viewing data in the admin panel

## 7. Production Security Rules (Optional)

For production, use more secure rules like:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Signal data - allow read/write for authenticated users
    match /signalData/{document} {
      allow read, write: if true; // Replace with authentication rules
    }
    
    // Tickets - allow read/write for authenticated users  
    match /tickets/{document} {
      allow read, write: if true; // Replace with authentication rules
    }
  }
}
```

## 8. Enable Offline Persistence (Optional)

The app includes fallback to local storage when Firebase is unavailable, so it works offline.

## 9. Monitoring Usage

Monitor your database usage in Firebase Console > Usage tab to stay within free tier limits:

- **Reads**: 50K/day (free tier)
- **Writes**: 20K/day (free tier) 
- **Deletes**: 20K/day (free tier)
- **Storage**: 1GB (free tier)

## Troubleshooting

### Common Issues:

1. **"Permission denied" errors**: Check Firestore security rules
2. **"Firebase not initialized"**: Verify configuration in `config/firebase.js`
3. **Network errors**: Check internet connection and Firebase status
4. **Data not syncing**: Check console logs for specific error messages

### Debug Steps:

1. Check browser/device console for error messages
2. Verify Firebase project configuration
3. Test with Firebase emulator for local development
4. Check Firebase Console for any service issues

## Alternative: Using Firebase Emulator (For Local Development)

If you want to test without setting up a real Firebase project:

1. Install Firebase CLI: `npm install -g firebase-tools`
2. Run: `firebase login`
3. Initialize: `firebase init firestore`  
4. Start emulator: `firebase emulators:start --only firestore`
5. Uncomment emulator lines in `config/firebase.js`

This allows local testing without using your Firebase quota.