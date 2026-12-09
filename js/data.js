// ============================================================
// Firestore / Storage bilan ishlash (ma'lumotlar qatlami).
// Kolleksiyalar: users, projects, products, talents, interests, rateLimits, newsletter
// ============================================================
import {
  auth, db, storage, isConfigured, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where,
  limit, writeBatch, serverTimestamp, storageRef, uploadBytes, deleteObject, storageUrl
} from './firebase.js';
import { LIMITS } from './constants.js';
import { safeUrl } from './utils.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WITH_CONTACT = new Set(['projects', 'talents']); // aloqa ma'lumoti alohida yopiq hujjatda

// --- Ommaviy ro'yxatlar: faqat tasdiqlangan (approved) e'lonlar ---
export async function fetchApproved(col) {
  if (!isConfigured) throw Object.assign(new Error('not-configured'), { code: 'not-configured' });
  const snap = await getDocs(query(collection(db, col), where('status', '==', 'approved'), limit(300)));
  return snap.docs.map(d => ({ id: d.id, col, ...d.data() }));
}

// Rasm manzili: Storage yo'li → ochiq URL; namuna (seed) e'lonlarda tashqi URL; aks holda standart muqova
const ALLOWED_IMAGE_HOSTS = ['images.unsplash.com', 'firebasestorage.googleapis.com', '127.0.0.1', 'localhost'];
export function imageSrc(item) {
  if (item?.imagePath) return storageUrl(item.imagePath);
  if (item?.imageUrl) {
    const url = safeUrl(item.imageUrl);
    if (url.startsWith('assets/')) return url;
    try { if (ALLOWED_IMAGE_HOSTS.includes(new URL(url).hostname)) return url; } catch { /* e'tiborsiz */ }
  }
  return 'assets/images/placeholder-cover.svg';
}

// --- Kunlik limit (rate limit) ---
// rateLimits/{uid}_{kind} hujjati e'lon bilan BIR batch ichida yangilanadi;
// firestore.rules buni tekshiradi, shuning uchun limitni chetlab o'tib bo'lmaydi.
async function readLimit(uid, kind) {
  const ref = doc(db, 'rateLimits', `${uid}_${kind}`);
  const snap = await getDoc(ref);
  return { ref, data: snap.exists() ? snap.data() : null };
}

function limitError(resetAt) {
  const p = n => String(n).padStart(2, '0');
  const time = `${p(resetAt.getDate())}.${p(resetAt.getMonth() + 1)} soat ${p(resetAt.getHours())}:${p(resetAt.getMinutes())}`;
  return Object.assign(new Error(`Kunlik limit tugadi. ${time} dan keyin yana yuborishingiz mumkin.`), { code: 'rate-limit' });
}

function nextLimit(current, max, col, id) {
  const d = current.data;
  const start = d?.windowStart?.toMillis?.() ?? 0;
  // 2 daqiqalik zaxira: qurilma soati server soatidan farq qilsa ham qoida rad etmasligi uchun
  const expired = !d || Date.now() > start + DAY_MS + 120000;
  if (expired) return { count: 1, windowStart: serverTimestamp(), lastCol: col, lastId: id };
  if (d.count >= max) throw limitError(new Date(start + DAY_MS));
  return { count: d.count + 1, windowStart: d.windowStart, lastCol: col, lastId: id };
}

export async function quota(uid) {
  const { data } = await readLimit(uid, 'submit');
  const start = data?.windowStart?.toMillis?.() ?? 0;
  if (!data || Date.now() > start + DAY_MS) return { used: 0, max: LIMITS.submitPerDay };
  return { used: data.count, max: LIMITS.submitPerDay, resetAt: new Date(start + DAY_MS) };
}

// --- E'lon yuborish (loyiha / mahsulot / mutaxassis). Holat har doim "pending". ---
export async function submitListing(col, fields, { contact = null, image = null } = {}) {
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('auth'), { code: 'permission-denied' });
  const limitDoc = await readLimit(user.uid, 'submit');
  const ref = doc(collection(db, col));
  const limitData = nextLimit(limitDoc, LIMITS.submitPerDay, col, ref.id);

  let imagePath = null;
  if (image && storage) {
    imagePath = `uploads/${user.uid}/${col}/${ref.id}.${image.ext}`;
    await uploadBytes(storageRef(storage, imagePath), image.file, { contentType: image.type });
  }
  const data = { ...fields, ownerUid: user.uid, status: 'pending', rejectReason: null, createdAt: serverTimestamp() };
  if (imagePath) data.imagePath = imagePath;

  const batch = writeBatch(db);
  batch.set(ref, data);
  if (WITH_CONTACT.has(col) && contact) batch.set(doc(db, col, ref.id, 'private', 'info'), { contact });
  batch.set(limitDoc.ref, limitData);
  try {
    await batch.commit();
  } catch (err) {
    if (imagePath) deleteObject(storageRef(storage, imagePath)).catch(() => {});
    throw err;
  }
  return ref.id;
}

// --- Qiziqish bildirish ---
export async function submitInterest(target, { name, contact, message }) {
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('auth'), { code: 'permission-denied' });
  const limitDoc = await readLimit(user.uid, 'interest');
  const ref = doc(collection(db, 'interests'));
  const limitData = nextLimit(limitDoc, LIMITS.interestPerDay, 'interests', ref.id);
  const batch = writeBatch(db);
  batch.set(ref, {
    targetType: target.col,               // projects | products | talents | platform
    targetId: target.id || null,
    targetTitle: target.title,
    targetOwnerUid: target.ownerUid || null,
    fromUid: user.uid,
    fromEmail: String(user.email || '').toLowerCase(),
    fromName: name,
    contact,
    message,
    createdAt: serverTimestamp()
  });
  batch.set(limitDoc.ref, limitData);
  await batch.commit();
  return ref.id;
}

// --- Saqlanganlar: users/{uid}/saved/{col_id} ---
export async function listSaved(uid) {
  const snap = await getDocs(collection(db, 'users', uid, 'saved'));
  return snap.docs.map(d => ({ key: d.id, ...d.data() }));
}

export async function setSaved(uid, item, saved) {
  const ref = doc(db, 'users', uid, 'saved', `${item.col}_${item.id}`);
  if (saved) await setDoc(ref, { type: item.col, itemId: item.id, title: String(item.title || item.name || '').slice(0, 120), savedAt: serverTimestamp() });
  else await deleteDoc(ref);
}

// --- "Mening sahifam" uchun ---
export async function mySubmissions(uid) {
  const cols = ['projects', 'products', 'talents'];
  const results = await Promise.all(cols.map(col =>
    getDocs(query(collection(db, col), where('ownerUid', '==', uid), limit(100)))
      .then(s => s.docs.map(d => ({ id: d.id, col, ...d.data() })))));
  return results.flat().sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}

export async function receivedInterests(uid) {
  const snap = await getDocs(query(collection(db, 'interests'), where('targetOwnerUid', '==', uid), limit(200)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}

// Foydalanuvchi o'zining tasdiqlanmagan (pending/rejected) e'lonini o'chiradi
export async function deleteOwnListing(item) {
  const batch = writeBatch(db);
  if (WITH_CONTACT.has(item.col)) batch.delete(doc(db, item.col, item.id, 'private', 'info'));
  batch.delete(doc(db, item.col, item.id));
  await batch.commit();
  if (item.imagePath && storage) await deleteObject(storageRef(storage, item.imagePath)).catch(() => {});
}

export async function subscribeNewsletter(uid, email) {
  await setDoc(doc(db, 'newsletter', uid), { email, createdAt: serverTimestamp() });
}
