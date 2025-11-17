import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, initializeFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Your Firebase configuration
// Real Firebase config values from Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAXo1BUoNQofSf-j_aMF7zDNWoGjnhi84U",
  authDomain: "networkapp-137e0.firebaseapp.com",
  projectId: "networkapp-137e0",
  storageBucket: "networkapp-137e0.firebasestorage.app",
  messagingSenderId: "211088316087",
  appId: "1:211088316087:web:d964b2c70e8755c7831f32",
  measurementId: "G-YRD994ZZ3N"
};

// Check if this is a demo/test configuration
const isDemo = firebaseConfig.apiKey.includes('demo') || firebaseConfig.projectId.includes('demo');

// Initialize Firebase only if not in demo mode
let app = null;
let db = null;

if (!isDemo) {
  try {
    // Check if Firebase app is already initialized
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApps()[0];
    }
    
    // Initialize Firestore with React Native compatibility
    try {
      db = getFirestore(app);
    } catch (error) {
      // If getFirestore fails, try initializeFirestore for React Native
      db = initializeFirestore(app, {
        experimentalForceLongPolling: true, // For React Native
      });
    }
    
    // For development, you can use the Firestore emulator
    // Uncomment the lines below if using the emulator
    // if (__DEV__) {
    //   connectFirestoreEmulator(db, 'localhost', 8080);
    // }
    
    console.log('✅ Firebase initialized successfully');
  } catch (error) {
    console.warn('⚠️ Firebase initialization failed:', error.message);
    console.log('📝 Please check FIREBASE_SETUP.md for configuration instructions');
  }
} else {
  console.log('🔧 Running in demo mode - please configure Firebase for production use');
  console.log('📝 Check FIREBASE_SETUP.md for setup instructions');
}

export { db, isDemo };
export default app;