// ============================================================
// LOYHALINK — Firebase sozlamalari
// Bu fayl SIZ tahrirlaydigan yagona JS fayl.
// Firebase Console → Project settings → "Your apps" → Web app → firebaseConfig
// qiymatlarini quyidagi obyektga joylang (docs/QOLLANMA.md, 4-qadam).
// Eslatma: bu kalitlar maxfiy emas — xavfsizlikni firestore.rules / storage.rules ta'minlaydi.
// ============================================================
export const firebaseConfig = {
  apiKey: 'AIzaSyDamMA_WF5gdT4N_2ZyHtKm-ZK734C9NXg',
  authDomain: 'loyhalink-app.firebaseapp.com',
  projectId: 'loyhalink-app',
  storageBucket: 'loyhalink-app.firebasestorage.app',
  messagingSenderId: '60540219915',
  appId: '1:60540219915:web:6dff40d6ccfda9d3e68d0e'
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
