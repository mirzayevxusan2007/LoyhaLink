// ============================================================
// Xavfsizlik qoidalari testlari (Firebase emulyatorida ishlaydi).
// Ishga tushirish:  npm run test:rules
// ============================================================
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp, Timestamp
} from 'firebase/firestore';
import { ref, uploadBytes, deleteObject } from 'firebase/storage';

let env;
const ADMIN_EMAIL = 'admin@example.com';
const ALICE = { uid: 'alice', token: { email: 'alice@gmail.com', email_verified: true } };
const BOB = { uid: 'bob', token: { email: 'bob@gmail.com', email_verified: true } };
const ADMIN = { uid: 'adm', token: { email: ADMIN_EMAIL, email_verified: true } };
const DOC_ADMIN = { uid: 'adm2', token: { email: 'moderator@gmail.com', email_verified: true } };
const FAKE_ADMIN = { uid: 'fake', token: { email: ADMIN_EMAIL, email_verified: false } };

const ctx = who => who ? env.authenticatedContext(who.uid, who.token) : env.unauthenticatedContext();
const db = who => ctx(who).firestore();
const future = days => Timestamp.fromDate(new Date(Date.now() + days * 86400000));

const project = (uid, extra = {}) => ({
  title: 'Sinov loyihasi', category: 'education', supportType: 'grant',
  problem: 'Bu muammo tavsifi yigirma belgidan uzun.', goal: 'Maqsad: natija',
  amount: 5000000, deadline: future(30), ownerName: 'Jamoa',
  ownerUid: uid, status: 'pending', rejectReason: null, createdAt: serverTimestamp(), ...extra
});

// Haqiqiy ilova kabi: e'lon + aloqa + limit hisoblagichi bitta batch'da
async function submit(who, col, data, { contact = 'tel: 123', limit = 'auto', id } = {}) {
  const fs = db(who);
  const ref = id ? doc(fs, col, id) : doc(collection(fs, col));
  const b = writeBatch(fs);
  b.set(ref, data);
  if (contact && col !== 'products') b.set(doc(fs, col, ref.id, 'private', 'info'), { contact });
  if (limit === 'auto') {
    const rlRef = doc(fs, 'rateLimits', `${who.uid}_submit`);
    const snap = await getDoc(rlRef);
    const cur = snap.exists() ? snap.data() : null;
    const expired = !cur || Date.now() > cur.windowStart.toMillis() + 86400000;
    b.set(rlRef, expired ? { count: 1, windowStart: serverTimestamp(), lastCol: col, lastId: ref.id }
      : { count: cur.count + 1, windowStart: cur.windowStart, lastCol: col, lastId: ref.id });
  }
  await b.commit();
  return ref.id;
}

async function seed(path, data) {
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), ...path.split('/')), data); });
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-loyhalink',
    firestore: { rules: readFileSync('firestore.rules', 'utf8').replaceAll('mirzayevxusan2007@gmail.com', ADMIN_EMAIL), host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync('storage.rules', 'utf8').replaceAll('mirzayevxusan2007@gmail.com', ADMIN_EMAIL), host: '127.0.0.1', port: 9199 }
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); await env.clearStorage(); });

// ---------------- Foydalanuvchi profili ----------------
test('profil: o‘zini yaratadi, boshqaning profilini o‘qiy olmaydi, admin o‘qiydi', async () => {
  const profile = e => ({ name: 'Alice', email: e, photoURL: null, createdAt: serverTimestamp(), consentAt: serverTimestamp(), consentVersion: '2026-12', lastLoginAt: serverTimestamp() });
  await assertFails(setDoc(doc(db(ALICE), 'users', 'alice'), profile('boshqa@gmail.com')));
  await assertSucceeds(setDoc(doc(db(ALICE), 'users', 'alice'), profile('alice@gmail.com')));
  await assertFails(setDoc(doc(db(BOB), 'users', 'alice'), profile('bob@gmail.com')));
  await assertFails(getDoc(doc(db(BOB), 'users', 'alice')));
  await assertSucceeds(getDoc(doc(db(ADMIN), 'users', 'alice')));
  await assertFails(getDoc(doc(db(FAKE_ADMIN), 'users', 'alice')));
  await assertFails(updateDoc(doc(db(ALICE), 'users', 'alice'), { email: 'x@gmail.com' }));
  await assertSucceeds(updateDoc(doc(db(ALICE), 'users', 'alice'), { lastLoginAt: serverTimestamp() }));
});

// ---------------- E'lon yuborish ----------------
test('loyiha: pending holatda yuboriladi; approved/boshqa ownerUid rad etiladi', async () => {
  await assertSucceeds(submit(ALICE, 'projects', project('alice')));
  await assertFails(submit(ALICE, 'projects', project('alice', { status: 'approved' })));
  await assertFails(submit(ALICE, 'projects', project('bob')));
  await assertFails(submit(ALICE, 'projects', project('alice', { hacked: true })));
  await assertFails(submit(ALICE, 'projects', project('alice', { title: 'ab' })));
  await assertFails(submit(ALICE, 'projects', project('alice', { deadline: future(-1) })));
  await assertFails(submit(ALICE, 'projects', project('alice', { amount: 1.5 })));
});

test('loyiha: limit hisoblagichisiz yuborib bo‘lmaydi', async () => {
  await assertFails(submit(ALICE, 'projects', project('alice'), { limit: 'none' }));
});

test('limit: 24 soatda 5 tadan ortiq e’lon yuborib bo‘lmaydi', async () => {
  for (let i = 0; i < 5; i++) await assertSucceeds(submit(ALICE, 'projects', project('alice')));
  await assertFails(submit(ALICE, 'projects', project('alice')));
  // hisoblagichni qo'lda "tiklash" ham mumkin emas (24 soat o'tmagan)
  const fs = db(ALICE); const r = doc(collection(fs, 'projects'));
  const b2 = writeBatch(fs); b2.set(r, project('alice'));
  b2.set(doc(fs, 'rateLimits', 'alice_submit'), { count: 1, windowStart: serverTimestamp(), lastCol: 'projects', lastId: r.id });
  b2.set(doc(fs, 'projects', r.id, 'private', 'info'), { contact: 'tel: 1' });
  await assertFails(b2.commit());
});

test('limit: 24 soat o‘tgach hisob qaytadan boshlanadi', async () => {
  await seed('rateLimits/alice_submit', { count: 5, windowStart: Timestamp.fromDate(new Date(Date.now() - 25 * 3600000)), lastCol: 'projects', lastId: 'old' });
  await assertSucceeds(submit(ALICE, 'projects', project('alice')));
});

test('limit: boshqa foydalanuvchi hisoblagichini o‘zgartira olmaydi', async () => {
  await assertFails(setDoc(doc(db(BOB), 'rateLimits', 'alice_submit'), { count: 1, windowStart: serverTimestamp(), lastCol: 'projects', lastId: 'x' }));
});

test('mahsulot: mualliflik huquqi tasdig‘i majburiy, rasm yo‘li faqat o‘ziniki', async () => {
  const product = (extra = {}) => ({ title: 'Shablon', category: 'design', format: 'PDF', price: 45000,
    description: 'Tavsif yigirma belgidan uzunroq matn.', ownerName: 'Alice', copyrightConfirmed: true,
    ownerUid: 'alice', status: 'pending', rejectReason: null, createdAt: serverTimestamp(), ...extra });
  await assertSucceeds(submit(ALICE, 'products', product(), { id: 'p1aaaaaaaaaaaaaaaaaa' }));
  await assertFails(submit(ALICE, 'products', product({ copyrightConfirmed: false })));
  await assertSucceeds(submit(ALICE, 'products', product({ imagePath: 'uploads/alice/products/p2aaaaaaaaaaaaaaaaaa.png' }), { id: 'p2aaaaaaaaaaaaaaaaaa' }));
  await assertFails(submit(ALICE, 'products', product({ imagePath: 'uploads/bob/products/p3aaaaaaaaaaaaaaaaaa.png' }), { id: 'p3aaaaaaaaaaaaaaaaaa' }));
  await assertFails(submit(ALICE, 'products', product({ imageUrl: 'javascript:alert(1)' })));
});

// ---------------- O'qish va status ----------------
test('o‘qish: ommaga faqat approved; egasi o‘z pending e’lonini ko‘radi', async () => {
  await seed('projects/ok', { ...project('alice'), status: 'approved', createdAt: Timestamp.now() });
  await seed('projects/wait', { ...project('alice'), createdAt: Timestamp.now() });
  await assertSucceeds(getDoc(doc(db(null), 'projects', 'ok')));
  await assertFails(getDoc(doc(db(null), 'projects', 'wait')));
  await assertFails(getDoc(doc(db(BOB), 'projects', 'wait')));
  await assertSucceeds(getDoc(doc(db(ALICE), 'projects', 'wait')));
  await assertSucceeds(getDocs(query(collection(db(null), 'projects'), where('status', '==', 'approved'))));
  await assertFails(getDocs(collection(db(null), 'projects')));
  await assertSucceeds(getDocs(query(collection(db(ALICE), 'projects'), where('ownerUid', '==', 'alice'))));
  await assertFails(getDocs(query(collection(db(BOB), 'projects'), where('ownerUid', '==', 'alice'))));
});

test('status: foydalanuvchi o‘zgartira olmaydi; admin (ro‘yxat yoki admins/ hujjati) o‘zgartiradi', async () => {
  await seed('projects/x', { ...project('alice'), createdAt: Timestamp.now() });
  await seed(`admins/${DOC_ADMIN.token.email}`, { role: 'admin' });
  await assertFails(updateDoc(doc(db(ALICE), 'projects', 'x'), { status: 'approved' }));
  await assertFails(updateDoc(doc(db(FAKE_ADMIN), 'projects', 'x'), { status: 'approved' }));
  await assertFails(updateDoc(doc(db(ADMIN), 'projects', 'x'), { status: 'rejected' })); // sababsiz rad
  await assertSucceeds(updateDoc(doc(db(ADMIN), 'projects', 'x'), { status: 'rejected', rejectReason: 'Ma’lumot yetarli emas' }));
  await assertSucceeds(updateDoc(doc(db(DOC_ADMIN), 'projects', 'x'), { status: 'approved', rejectReason: null }));
  await assertFails(updateDoc(doc(db(ADMIN), 'projects', 'x'), { ownerUid: 'bob' }));
  // tasdiqlangan e'lonni egasi o'chira olmaydi, admin o'chiradi
  await assertFails(deleteDoc(doc(db(ALICE), 'projects', 'x')));
  await assertSucceeds(deleteDoc(doc(db(ADMIN), 'projects', 'x')));
  // admins kolleksiyasiga hech kim yoza olmaydi
  await assertFails(setDoc(doc(db(ADMIN), 'admins', 'bob@gmail.com'), { role: 'admin' }));
});

test('aloqa ma’lumoti: tasdiqlangan bo‘lsa ham ommaga yopiq', async () => {
  const id = await submit(ALICE, 'projects', project('alice'), { contact: '+998 90 000 00 00' });
  await env.withSecurityRulesDisabled(async c => updateDoc(doc(c.firestore(), 'projects', id), { status: 'approved' }));
  await assertFails(getDoc(doc(db(null), 'projects', id, 'private', 'info')));
  await assertFails(getDoc(doc(db(BOB), 'projects', id, 'private', 'info')));
  await assertSucceeds(getDoc(doc(db(ALICE), 'projects', id, 'private', 'info')));
  await assertSucceeds(getDoc(doc(db(ADMIN), 'projects', id, 'private', 'info')));
  // mavjud e'longa begona aloqa hujjati qo'shib bo'lmaydi
  await assertFails(setDoc(doc(db(BOB), 'projects', id, 'private', 'info2'), { contact: 'xxx' }));
});

// ---------------- Qiziqishlar ----------------
test('qiziqish: faqat tasdiqlangan e’longa, to‘g‘ri egasi bilan; egasi va admin o‘qiydi', async () => {
  await seed('projects/ok', { ...project('alice'), status: 'approved', createdAt: Timestamp.now() });
  await seed('projects/wait', { ...project('alice'), createdAt: Timestamp.now() });
  const interest = async (who, target, extra = {}) => {
    const fs = db(who); const r = doc(collection(fs, 'interests'));
    const rlRef = doc(fs, 'rateLimits', `${who.uid}_interest`); const snap = await getDoc(rlRef); const cur = snap.exists() ? snap.data() : null;
    const b = writeBatch(fs);
    b.set(r, { targetType: 'projects', targetId: target, targetTitle: 'Sinov loyihasi', targetOwnerUid: 'alice', fromUid: who.uid, fromEmail: who.token.email,
      fromName: 'Bob', contact: 'bob@gmail.com', message: 'Qiziqaman!', createdAt: serverTimestamp(), ...extra });
    b.set(rlRef, cur ? { count: cur.count + 1, windowStart: cur.windowStart, lastCol: 'interests', lastId: r.id } : { count: 1, windowStart: serverTimestamp(), lastCol: 'interests', lastId: r.id });
    await b.commit(); return r.id;
  };
  await assertSucceeds(interest(BOB, 'ok'));
  await assertFails(interest(BOB, 'wait'));
  await assertFails(interest(BOB, 'ok', { targetOwnerUid: 'bob' }));
  await assertFails(interest(BOB, 'ok', { fromEmail: 'boshqa@gmail.com' }));
  const iid = await interest(BOB, 'ok');
  await assertSucceeds(getDoc(doc(db(ALICE), 'interests', iid)));
  await assertSucceeds(getDoc(doc(db(BOB), 'interests', iid)));
  await assertSucceeds(getDoc(doc(db(ADMIN), 'interests', iid)));
  await assertFails(getDoc(doc(db({ uid: 'eve', token: { email: 'eve@gmail.com', email_verified: true } }), 'interests', iid)));
  await assertSucceeds(getDocs(query(collection(db(ALICE), 'interests'), where('targetOwnerUid', '==', 'alice'))));
});

// ---------------- Saqlanganlar ----------------
test('saqlanganlar: faqat o‘zining ro‘yxati', async () => {
  const s = { type: 'projects', itemId: 'ok', title: 'Sinov', savedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(db(ALICE), 'users', 'alice', 'saved', 'projects_ok'), s));
  await assertFails(setDoc(doc(db(ALICE), 'users', 'alice', 'saved', 'boshqa_kalit'), s));
  await assertFails(setDoc(doc(db(BOB), 'users', 'alice', 'saved', 'projects_ok'), s));
  await assertFails(getDocs(collection(db(BOB), 'users', 'alice', 'saved')));
  await assertSucceeds(getDocs(collection(db(ALICE), 'users', 'alice', 'saved')));
});

// ---------------- Storage ----------------
const png = size => { const b = new Uint8Array(size); b.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); return b; };

test('storage: faqat o‘z papkasiga, ≤2 MB, jpg/png/webp', async () => {
  const st = who => ctx(who).storage();
  await assertSucceeds(uploadBytes(ref(st(ALICE), 'uploads/alice/projects/abcdefghij0123456789.png'), png(2048), { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st(ALICE), 'uploads/bob/projects/abcdefghij0123456789.png'), png(2048), { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st(ALICE), 'uploads/alice/projects/abcdefghij0123456780.png'), png(2 * 1024 * 1024 + 10), { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st(ALICE), 'uploads/alice/projects/abcdefghij0123456781.png'), png(100), { contentType: 'text/html' }));
  await assertFails(uploadBytes(ref(st(ALICE), 'uploads/alice/projects/abcdefghij0123456782.html'), png(100), { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st(ALICE), 'uploads/alice/projects/abcdefghij0123456783.jpg'), png(100), { contentType: 'image/png' }));
  await assertFails(uploadBytes(ref(st(null), 'uploads/alice/projects/abcdefghij0123456784.png'), png(100), { contentType: 'image/png' }));
  await assertFails(deleteObject(ref(st(BOB), 'uploads/alice/projects/abcdefghij0123456789.png')));
  await assertSucceeds(deleteObject(ref(st(ADMIN), 'uploads/alice/projects/abcdefghij0123456789.png')));
});

// ---------------- NAMUNA (admin paneldagi tugma) ----------------
import { buildSamples } from '../js/seed-data.js';

test('namuna: admin batch bilan qo‘shadi/o‘chiradi; oddiy foydalanuvchi qo‘sha olmaydi', async () => {
  const samples = buildSamples({ now: () => serverTimestamp(), daysFromNow: future });
  const adm = db(ADMIN);
  const b = writeBatch(adm);
  for (const { col, id, data } of samples) b.set(doc(adm, col, id), data);
  await assertSucceeds(b.commit());
  await assertSucceeds(getDoc(doc(db(null), 'projects', 'namuna-pj-1')));
  const one = samples.find(s => s.col === 'products');
  await assertFails(setDoc(doc(db(ALICE), 'products', 'namuna-x'), one.data));
  await assertFails(setDoc(doc(db(FAKE_ADMIN), 'products', 'namuna-x'), one.data));
  await assertFails(setDoc(doc(db(ADMIN), 'products', 'oddiy-id'), one.data));
  const snap = await getDocs(query(collection(db(ADMIN), 'talents'), where('isSample', '==', true)));
  assert.equal(snap.size, 4);
  await assertSucceeds(deleteDoc(doc(db(ADMIN), 'talents', 'namuna-tl-1')));
});
