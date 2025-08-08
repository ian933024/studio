// src/lib/firebase.ts
import { initializeApp, getApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBTwyP_8h010oPhn2d77y5lI3WDYozzWA8",
  authDomain: "naming-31b8c.firebaseapp.com",
  projectId: "naming-31b8c",
  storageBucket: "naming-31b8c.appspot.com",
  messagingSenderId: "398689067130",
  appId: "1:398689067130:web:c658fab2c565abbc5d1bc3",
  measurementId: "G-JSEDMT9LEH"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { app, db };
