// ============================================================
// LOYHALINK — Firebase sozlamalari
// Bu fayl SIZ tahrirlaydigan yagona JS fayl.
// Firebase Console → Project settings → "Your apps" → Web app → firebaseConfig
// qiymatlarini quyidagi obyektga joylang (docs/QOLLANMA.md, 4-qadam).
// Eslatma: bu kalitlar maxfiy emas — xavfsizlikni firestore.rules / storage.rules ta'minlaydi.
// ============================================================
export const firebaseConfig = {
  apiKey: 'AIzaSyAEZbGPzfOO-2fqNwj8d3wIyDpTPYR99IE',
  authDomain: 'loyhalink.firebaseapp.com',
  projectId: 'loyhalink',
  storageBucket: 'loyhalink.firebasestorage.app',
  messagingSenderId: '446501153505',
  appId: '1:446501153505:web:cd2fb92cec3e3fdedee5a0'
};

// Admin email manzillari (kichik harflarda).
// MUHIM: bu ro'yxat faqat interfeys uchun. Haqiqiy ruxsat firestore.rules va
// storage.rules ichidagi ADMIN ro'yxati yoki Firestore'dagi `admins/{email}` hujjati
// orqali tekshiriladi. Yangi admin qo'shishning eng oson yo'li — `admins` kolleksiyasiga
// hujjat qo'shish (docs/QOLLANMA.md, 8-qadam).
export const ADMIN_EMAILS = [
  'mirzayevxusan2007@gmail.com'
];

// Rasm yuklash (Cloud Storage). Yangi Firebase loyihalarida Storage faqat
// Blaze (to'lov kartasi ulangan, bepul limitli) tarifda ishlaydi.
// Agar Storage yoqilmagan bo'lsa, `false` qiling — formalarda rasm maydoni yashiriladi
// va e'lonlar standart muqova bilan ko'rsatiladi.
export const STORAGE_ENABLED = false; // Spark (bepul) tarif: rasm yuklash o'chiq

// Mahalliy emulyator rejimi: projectId "demo-" bilan boshlansa, Firebase emulyatorlariga ulanadi.
export const USE_EMULATORS = firebaseConfig.projectId.startsWith('demo-');
