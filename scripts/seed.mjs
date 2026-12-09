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
const base = () => ({ ownerUid: 'namuna', status: 'approved', rejectReason: null, isSample: true, createdAt: FieldValue.serverTimestamp() });
const unsplash = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=82`;

const products = [
  ['pd-1', 'Menejment: amaliy case study to‘plami', 'education', 'PDF', 25000, 'StudyLab', 'photo-1456324504439-367cee3b3c32', 'Menejment nazariyasini real vaziyatlar, muhokama savollari va yechimlar orqali mustahkamlash uchun o‘quv materiallari.', true],
  ['pd-2', 'Professional PowerPoint shablonlari', 'presentation', 'PPTX', 45000, 'SlidesCraft', 'photo-1552664730-d307ca884978', 'Loyiha taqdimoti, biznes taklifi va akademik himoyalar uchun tahrirlanadigan slayd dizaynlari.', true],
  ['pd-3', 'Startap uchun moliyaviy model', 'business', 'Excel / XLSX', 55000, 'BizModel', 'photo-1460925895917-afdab827c52f', 'Daromad, xarajat, pul oqimi, break-even va ssenariy tahlili uchun tayyor moliyaviy model.', true],
  ['pd-4', 'Minimalist Canva dizayn to‘plami', 'design', 'Canva / Figma', 35000, 'NafisDesign', 'photo-1545235617-9465d2a55698', 'Ijtimoiy tarmoqlar, e’lonlar va taqdimotlar uchun moslashtiriladigan vizual maketlar.', false],
  ['pd-5', 'Iqtisodiyot: formulalar va konspekt', 'education', 'PDF', 18000, 'EconoNotes', 'photo-1503676260728-1c00da094a0b', 'Asosiy iqtisodiy tushunchalar, formulalar va qisqa izohlar jamlangan o‘quv qo‘llanma.', false],
  ['pd-6', 'Loyiha boshqaruvi — Notion template', 'business', 'Notion', 30000, 'TaskFlow', 'photo-1498050108023-c5249f4df085', 'Vazifalar, muddatlar, jamoa rollari, risklar va KPI nazorati uchun tayyor ish maydoni.', false]
].map(([id, title, category, format, price, ownerName, img, description, featured]) => ({
  id: `namuna-${id}`, data: { ...base(), title, category, format, price, ownerName, description, featured, copyrightConfirmed: true, imageUrl: unsplash(img) }
}));

const projects = [
  ['pj-1', 'AIRWISE — aqlli havo monitoringi', 'technology', 'grant', 15000000, 56, 18, 'AIRWISE Team', 'photo-1581092921461-eab62e97a780', 'Auditoriyalardagi CO₂ darajasini kuzatish va shamollatish samaradorligi bo‘yicha ma’lumot yig‘ish uchun monitor prototipi.', '3–5 ta auditoriyada sinov, o‘lchov jurnali va ma’lumotlar panelini tayyorlash.', true],
  ['pj-2', 'ACCESSPATH — to‘siqsiz kampus xaritasi', 'social', 'sponsorship', 8000000, 65, 12, 'AccessPath', 'photo-1573496359142-b8d87734a5a2', 'Universitet binolaridagi kirish va harakatlanish yo‘nalishlarini tekshirib, QR orqali ochiladigan xarita yaratish tashabbusi.', 'Bitta bino bo‘yicha kamida 5 ta tekshirilgan marshrut va foydalanuvchi sinovi.', true],
  ['pj-3', 'EDUSPRINT — talaba talabaga o‘rgatadi', 'education', 'grant', 5000000, 35, 24, 'EduSprint Club', 'photo-1523240795612-9a054b0db644', 'Talabalar o‘zlari yaxshi biladigan ko‘nikmalarni 20–30 daqiqalik amaliy mini-darslar orqali tengdoshlariga o‘rgatadi.', '3 ta mini-dars, kamida 20 nafar qatnashchi va oldin/keyin test natijalari.', false],
  ['pj-4', 'BANNERCYCLE — bannerlardan yangi mahsulot', 'ecology', 'preorder', 12000000, 80, 9, 'BannerCycle', 'photo-1558618666-fcd25c85cd64', 'Eski reklama bannerlaridan qayta foydalaniladigan sumka va aksessuarlar ishlab chiqarish loyihasi.', 'Birinchi kichik partiyada 8–15 ta mahsulot prototipi va sifat sinovi.', true],
  ['pj-5', 'BOOKLOOP — kitob almashinuvi', 'education', 'sponsorship', 3000000, 30, 20, 'BookLoop', 'photo-1507842217343-583bb7270b66', 'Talabalar o‘rtasida QR-katalog va almashuv kuni orqali kitoblarni qayta muomalaga kiritish.', '20–30 ta kitobni katalogga kiritish va kamida 10 ta almashuvni tashkil qilish.', false],
  ['pj-6', 'LAST TRAY — ortiqcha ovqatni qutqarish', 'ecology', 'skill', 10000000, 41, 15, 'Last Tray', 'photo-1555507036-ab1f4038808a', 'Hamkor savdo nuqtalarida xavfsiz va yaroqli qolgan mahsulotlarni chegirmali to‘plamlar shaklida taklif qilish.', 'Bitta savdo nuqtasida 3–5 kunlik kichik, oziq-ovqat xavfsizligi talablariga mos pilot.', false]
].map(([id, title, category, supportType, amount, sampleProgress, days, ownerName, img, problem, goal, featured]) => ({
  id: `namuna-${id}`, data: { ...base(), title, category, supportType, amount, sampleProgress, deadline: daysFromNow(days), ownerName, problem, goal, featured, imageUrl: unsplash(img, 1000) }
}));

const talents = [
  ['tl-1', 'Dasturlash Klubi', 'dev', 'Frontend, backend va no-code yechimlar. Talabalar loyihalari uchun prototip va landing sahifalar tayyorlaymiz.', 'HTML/CSS, JavaScript, API'],
  ['tl-2', 'Grafik Dizayner', 'design', 'Brending, UI/UX va taqdimot slaydlari. Loyihangiz uchun logotip va vizual uslub ishlab chiqaman.', 'Figma, Canva, Branding'],
  ['tl-3', 'Marketing Komandasi', 'marketing', 'SMM, kontent reja va strategiya. Yangi tashabbuslarni auditoriyaga tanishtirishda yordam beramiz.', 'SMM, Copywriting, SEO'],
  ['tl-4', 'Tarjima Resurslari', 'translation', 'Matn tarjimasi, lokalizatsiya va tahrir: ingliz, rus va o‘zbek tillarida.', 'English, Русский, Uzbek']
].map(([id, name, skill, experience, tags]) => ({ id: `namuna-${id}`, data: { ...base(), name, skill, experience, tags } }));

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
  for (const [col, list] of [['products', products], ['projects', projects], ['talents', talents]]) {
    for (const { id, data } of list) batch.set(db.collection(col).doc(id), data);
  }
  await batch.commit();
  console.log(`✓ NAMUNA: ${products.length} mahsulot, ${projects.length} loyiha, ${talents.length} mutaxassis yozildi (status: approved).`);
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
