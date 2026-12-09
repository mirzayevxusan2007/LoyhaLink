#!/usr/bin/env node
// ============================================================
// LOYHALINK — NAMUNA (seed) ma'lumotlarini Firestore'ga yozish.
//
// Foydalanish:
//   node scripts/seed.mjs --key ./serviceAccount.json              # namuna e'lonlarni qo'shish
//   node scripts/seed.mjs --key ./serviceAccount.json --admin siz@gmail.com   # + adminni ro'yxatga olish
//   node scripts/seed.mjs --key ./serviceAccount.json --clear      # namunalarni o'chirish
//   node scripts/seed.mjs --emulator                               # mahalliy emulyatorga
//   node seed.mjs --project loyhalink                              # Google Cloud Shell'da (kalitsiz)
//
// serviceAccount.json: Firebase Console → Project settings → Service accounts →
// "Generate new private key". Bu fayl MAXFIY — hech qachon GitHub'ga yuklamang!
// Barcha namuna hujjatlar `isSample: true` va "namuna-" ID bilan belgilanadi; qayta ishga
// tushirish xavfsiz (mavjudlari yangilanadi, dublikat yaratilmaydi).
// ============================================================
import { readFileSync } from 'node:fs';
import { initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';
import { buildSamples } from '../js/seed-data.js';

const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const value = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };

if (flag('emulator')) {
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
  initializeApp({ projectId: value('project') || 'demo-loyhalink' });
} else if (!value('key') && value('project')) {
  // Google Cloud Shell: kalit faylisiz, kirgan Google hisobi orqali (Application Default Credentials)
  initializeApp({ credential: applicationDefault(), projectId: value('project') });
} else {
  const keyPath = value('key') || process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    console.error('Xato: --key ./serviceAccount.json yoki (Cloud Shell’da) --project PROJECT_ID ko‘rsating.');
    process.exit(1);
  }
  const key = JSON.parse(readFileSync(keyPath, 'utf8'));
  initializeApp({ credential: cert(key), projectId: key.project_id });
}
const db = getFirestore();

const daysFromNow = d => Timestamp.fromDate(new Date(Date.now() + d * 86400000));
const samples = buildSamples({ now: () => FieldValue.serverTimestamp(), daysFromNow });
const count = col => samples.filter(x => x.col === col).length;

async function clearSamples() {
  let n = 0;
  for (const col of ['projects', 'products', 'talents']) {
    const snap = await db.collection(col).where('isSample', '==', true).get();
    for (const d of snap.docs) { await db.recursiveDelete(d.ref); n++; }
  }
  console.log(`✓ ${n} ta NAMUNA e’lon o‘chirildi.`);
}

async function seed() {
  const batch = db.batch();
  for (const { col, id, data } of samples) batch.set(db.collection(col).doc(id), data);
  await batch.commit();
  console.log(`✓ NAMUNA: ${count('products')} mahsulot, ${count('projects')} loyiha, ${count('talents')} mutaxassis yozildi (status: approved).`);
}

const adminEmail = value('admin');
if (adminEmail) {
  const email = adminEmail.trim().toLowerCase();
  await db.collection('admins').doc(email).set({ role: 'admin', addedAt: FieldValue.serverTimestamp() });
  console.log(`✓ Admin qo‘shildi: ${email}`);
}
if (flag('clear')) await clearSamples();
else if (!flag('admin-only')) await seed();
process.exit(0);
