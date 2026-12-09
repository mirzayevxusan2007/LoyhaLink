// ============================================================
// Firebase'ni ishga tushirish va kerakli funksiyalarni bitta joydan eksport qilish.
// SDK versiyasini yangilash kerak bo'lsa — faqat shu fayldagi URL'larni o'zgartiring.
// ============================================================
import { firebaseConfig, STORAGE_ENABLED, USE_EMULATORS } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  onAuthStateChanged, signOut, connectAuthEmulator
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, updateDoc,
  deleteDoc, query, where, limit, writeBatch, serverTimestamp, Timestamp, getCountFromServer
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {
  getStorage, connectStorageEmulator, ref as storageRef, uploadBytes, deleteObject
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js';

// Konfiguratsiya hali joylanmaganini aniqlash (namuna qiymatlar "YOUR_" bilan boshlanadi)
export const isConfigured = !String(firebaseConfig.apiKey || '').startsWith('YOUR_');

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = 'uz';
export const db = getFirestore(app);
export const storage = STORAGE_ENABLED ? getStorage(app) : null;

if (USE_EMULATORS) {
  // Faqat mahalliy sinov uchun (docs/QOLLANMA.md, "Mahalliy sinov" bo'limi)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  if (storage) connectStorageEmulator(storage, '127.0.0.1', 9199);
}

// Storage'dagi fayl uchun ochiq URL (storage.rules `uploads/` ni o'qishga ruxsat beradi)
export function storageUrl(path) {
  const base = USE_EMULATORS ? 'http://127.0.0.1:9199' : 'https://firebasestorage.googleapis.com';
  return `${base}/v0/b/${encodeURIComponent(firebaseConfig.storageBucket)}/o/${encodeURIComponent(path)}?alt=media`;
}

export {
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut,
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, limit, writeBatch,
  serverTimestamp, Timestamp, getCountFromServer, storageRef, uploadBytes, deleteObject
};
