import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDv3rGXHi9V-aCmq0r2c_NgbK9FyFdKh8U",
  authDomain: "cookies-333ef.firebaseapp.com",
  projectId: "cookies-333ef",
  storageBucket: "cookies-333ef.firebasestorage.app",
  messagingSenderId: "759263479474",
  appId: "1:759263479474:web:c520c38e3c2fbe8f3bebab",
  measurementId: "G-32Y8SXL9KW"
};

// Initialize Firebase
// Added check for existing apps to prevent "Firebase App named '[DEFAULT]' already exists" error
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Initialize Analytics (safe check for environment and try-catch for restricted modes)
let analyticsInstance = null;
if (typeof window !== 'undefined') {
  try {
    analyticsInstance = getAnalytics(app);
  } catch (e) {
    console.warn("Firebase Analytics could not be initialized (likely blocked by browser settings). App functionality is unaffected.");
  }
}
export const analytics = analyticsInstance;