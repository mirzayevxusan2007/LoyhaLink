// ============================================================
// Google orqali kirish, rozilik (consent) oynasi va foydalanuvchi profili.
// Profil `users/{uid}` hujjatida avtomatik yaratiladi.
// ============================================================
import {
  auth, db, isConfigured, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  onAuthStateChanged, signOut, doc, getDoc, setDoc, updateDoc, serverTimestamp
} from './firebase.js';
import { CONSENT_VERSION } from './constants.js';
import { el, clean, toast, errorText } from './utils.js';
import { openModal, closeModal } from './modal.js';

let currentUser = null;
const listeners = new Set();

export const getUser = () => currentUser;
export function onUserChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Profil hujjati mavjud bo'lmasa yaratadi. Kirish faqat rozilik oynasi orqali amalga
// oshirilgani uchun, profil yaratilishi rozilik berilganini bildiradi.
// Profilni bir marta yaratish. Kirishdan keyin bu funksiya bir vaqtda ikki joydan
// chaqiriladi (kirish tugmasi va onAuthStateChanged) — ikkinchi yozuv qoidalarda
// "update" sifatida rad etilmasligi uchun bitta umumiy Promise ishlatiladi.
let profileJob = null; // { uid, promise }

async function createProfileIfMissing(user) {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return false;
  await setDoc(ref, {
    name: clean(user.displayName || '', 100),
    email: String(user.email || '').toLowerCase(),
    photoURL: user.photoURL && user.photoURL.length < 1000 ? user.photoURL : null,
    createdAt: serverTimestamp(),
    consentAt: serverTimestamp(),
    consentVersion: CONSENT_VERSION,
    lastLoginAt: serverTimestamp()
  });
  return true;
}

async function ensureProfile(user, { touchLogin = false } = {}) {
  if (!profileJob || profileJob.uid !== user.uid) {
    const promise = createProfileIfMissing(user);
    profileJob = { uid: user.uid, promise };
    promise.catch(() => { if (profileJob?.promise === promise) profileJob = null; }); // xatoda keyingi safar qayta urinadi
  }
  const created = await profileJob.promise;
  if (!created && touchLogin) await updateDoc(doc(db, 'users', user.uid), { lastLoginAt: serverTimestamp() });
}

export function initAuth() {
  // Redirect orqali kirilgan bo'lsa natijani qayta ishlash (popup bloklanganda ishlatiladi)
  getRedirectResult(auth).catch(err => console.warn('Redirect natijasi:', err?.code));
  return new Promise(resolve => {
    let first = true;
    onAuthStateChanged(auth, async user => {
      currentUser = user;
      if (user) {
        try { await ensureProfile(user); } catch (err) { console.warn('Profilni yaratib bo‘lmadi:', err?.code); }
      }
      listeners.forEach(fn => { try { fn(user); } catch (e) { console.error(e); } });
      if (first) { first = false; resolve(user); }
    });
  });
}

async function doGoogleSignIn() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    // Profil xatosi kirishni buzmasin (kirish baribir muvaffaqiyatli)
    try { await ensureProfile(result.user, { touchLogin: true }); }
    catch (e) { console.warn('Profilni yangilab bo‘lmadi:', e?.code); }
    return result.user;
  } catch (err) {
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider); // sahifa qayta yuklanadi
      return null;
    }
    throw err;
  }
}

const googleIcon = () => {
  // Google "G" belgisi (statik SVG, foydalanuvchi ma'lumoti emas)
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48'); svg.setAttribute('aria-hidden', 'true');
  [['#FFC107', 'M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z'],
   ['#FF3D00', 'M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z'],
   ['#4CAF50', 'M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z'],
   ['#1976D2', 'M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z']]
    .forEach(([fill, d]) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('fill', fill); p.setAttribute('d', d); svg.append(p); });
  return svg;
};

// Rozilik oynasi + Google tugmasi. Kirilgach foydalanuvchini qaytaradi (yoki null).
export function openSignIn(reason = 'Davom etish uchun Google hisobingiz bilan kiring.') {
  return new Promise(resolve => {
    let settled = false;
    const finish = user => { if (!settled) { settled = true; resolve(user); } };
    if (!isConfigured) {
      openModal('Firebase sozlanmagan', [el('p', { class: 'modal-lead', text: 'js/firebase-config.js fayliga Firebase konfiguratsiyasini joylang (docs/QOLLANMA.md).' })], { onClose: () => finish(null) });
      return;
    }
    const check = el('input', { type: 'checkbox', id: 'consentCheck' });
    const btn = el('button', { class: 'btn google-btn', type: 'button', disabled: true }, googleIcon(), 'Google orqali kirish');
    const error = el('p', { class: 'form-error', role: 'alert' });
    check.addEventListener('change', () => { btn.disabled = !check.checked; });
    btn.addEventListener('click', async () => {
      btn.disabled = true; error.textContent = '';
      try {
        const user = await doGoogleSignIn();
        if (user) { finish(user); closeModal(); toast(`Xush kelibsiz, ${clean(user.displayName || 'foydalanuvchi', 40)}!`); }
      } catch (err) {
        error.textContent = errorText(err);
        btn.disabled = !check.checked;
      }
    });
    openModal('LOYHALINK’ga kirish', [
      el('p', { class: 'modal-lead', text: reason }),
      el('div', { class: 'consent-box' },
        el('strong', { text: 'Qanday ma’lumotlar saqlanadi?' }),
        el('ul', {},
          el('li', { text: 'Google hisobingizdagi ism, email manzil va profil rasmi;' }),
          el('li', { text: 'siz yuborgan loyiha, mahsulot, mutaxassis profili va qiziqish bildirishlar;' }),
          el('li', { text: 'saqlangan e’lonlar ro‘yxati va kirish vaqti.' })),
        el('p', { text: 'Ma’lumotlar Google Firebase serverlarida saqlanadi. Aloqa ma’lumotlaringiz faqat siz, tegishli e’lon egasi va moderatorlarga ko‘rinadi. To‘lov ma’lumotlari so‘ralmaydi.' }),
        el('a', { href: 'privacy.html', target: '_blank', rel: 'noopener', text: 'Maxfiylik siyosatini o‘qish ↗' })),
      el('label', { class: 'check-row', for: 'consentCheck' }, check,
        el('span', { text: 'Maxfiylik siyosati bilan tanishdim va ma’lumotlarim yuqoridagi maqsadlarda saqlanishiga roziman.' })),
      error,
      el('div', { class: 'modal-actions' }, el('button', { class: 'btn btn-light', type: 'button', onclick: () => closeModal() }, 'Bekor qilish'), btn)
    ], { onClose: () => finish(currentUser) });
  });
}

// Kirgan foydalanuvchini qaytaradi; kirmagan bo'lsa kirish oynasini ochadi
export async function requireUser(reason) {
  if (currentUser) return currentUser;
  return openSignIn(reason);
}

export async function logout() {
  await signOut(auth);
  toast('Hisobdan chiqdingiz.');
}
