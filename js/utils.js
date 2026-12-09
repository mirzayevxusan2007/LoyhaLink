// ============================================================
// Yordamchi funksiyalar: xavfsiz DOM, matnni tozalash, rasm tekshiruvi, format.
// QOIDA: foydalanuvchi ma'lumoti hech qachon innerHTML orqali qo'yilmaydi —
// faqat el() / textContent ishlatiladi.
// ============================================================
import { LIMITS } from './constants.js';

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// Xavfsiz URL: faqat https/http, mailto, nisbiy yo'l yoki "#" ruxsat etiladi
export function safeUrl(url) {
  const s = String(url ?? '').trim();
  if (s.startsWith('#') || s.startsWith('/') || s.startsWith('./') || /^[a-z0-9_-]+\.html/i.test(s) || s.startsWith('assets/')) return s;
  try {
    const u = new URL(s, location.href);
    if (['https:', 'http:', 'mailto:'].includes(u.protocol)) return u.href;
  } catch { /* noto'g'ri URL */ }
  return '#';
}

// DOM element yaratish. Matnlar faqat text node sifatida qo'shiladi.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = String(value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'src' || key === 'href') node.setAttribute(key, safeUrl(value));
    else if (key === 'value') node.value = String(value);
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// Kiritilgan matnni tozalash: HTML teglar, ko'rinmas va boshqaruv belgilari olib tashlanadi,
// bo'sh joylar me'yorlanadi va uzunlik cheklanadi.
export function clean(value, max = 500, { multiline = false } = {}) {
  let s = String(value ?? '').normalize('NFC');
  s = s.replace(/<[^>]*>?/g, '');                                   // HTML teglar
  s = s.replace(/[​-‏‪-‮⁠-⁤﻿]/g, ''); // ko'rinmas belgilar
  if (multiline) {
    s = s.replace(/\r\n?/g, '\n').replace(/[\x00-\x09\x0B-\x1F\x7F]/g, ' ');
    s = s.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n');
  } else {
    s = s.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ');
  }
  return s.trim().slice(0, max);
}

export const isEmail = v => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(String(v || ''));

// Rasmni tekshirish: turi (jpg/png/webp), hajmi (≤ 2 MB) va fayl "imzosi" (magic bytes)
export async function validateImage(file) {
  if (!file) return { ok: false, error: 'Rasm tanlanmagan.' };
  const ext = LIMITS.imageTypes[file.type];
  if (!ext) return { ok: false, error: 'Faqat JPG, PNG yoki WEBP rasm yuklash mumkin.' };
  if (file.size > LIMITS.imageMaxBytes) return { ok: false, error: 'Rasm hajmi 2 MB dan oshmasligi kerak.' };
  if (file.size < 100) return { ok: false, error: 'Rasm fayli buzilgan ko‘rinadi.' };
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpg = b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47;
  const isWebp = String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP';
  const real = isJpg ? 'jpg' : isPng ? 'png' : isWebp ? 'webp' : null;
  if (!real || real !== ext) return { ok: false, error: 'Fayl mazmuni rasm formatiga mos emas.' };
  return { ok: true, file, ext, type: file.type };
}

export const money = n => new Intl.NumberFormat('uz-UZ').format(Number(n) || 0) + ' so‘m';

export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  const d = ts instanceof Date ? ts : new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(ts) {
  const d = toDate(ts);
  if (!d) return '—';
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function daysLeft(ts) {
  const d = toDate(ts);
  if (!d) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

export function initials(name) {
  const parts = clean(name, 60).split(' ').filter(Boolean);
  return ((parts[0]?.[0] || '?') + (parts[1]?.[0] || '')).toUpperCase();
}

let toastTimer = null;
export function toast(message) {
  const node = $('#toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 3200);
}

// Firebase xatolarini foydalanuvchiga tushunarli o'zbekcha matnga aylantirish
export function errorText(err) {
  const code = err?.code || '';
  if (code === 'rate-limit') return err.message;
  if (code === 'permission-denied' || code === 'storage/unauthorized') return 'Ruxsat yo‘q yoki ma’lumot talablarga mos emas. Maydonlarni tekshiring.';
  if (code === 'unavailable' || code === 'auth/network-request-failed') return 'Internet aloqasi yo‘q. Qayta urinib ko‘ring.';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Kirish oynasi yopildi.';
  if (code === 'auth/unauthorized-domain') return 'Bu domen Firebase’da ruxsat etilmagan (Authorized domains).';
  if (code === 'storage/quota-exceeded') return 'Fayl saqlash limiti tugagan.';
  return 'Xatolik yuz berdi. Keyinroq qayta urinib ko‘ring.';
}

// Rasm elementi: yuklanmasa standart fon ko'rsatiladi (CSP uchun inline onerror ishlatilmaydi)
export function imageEl(src, alt) {
  const img = el('img', { src, alt: alt || '', loading: 'lazy', decoding: 'async' });
  img.addEventListener('error', () => {
    img.style.display = 'none';
    img.parentElement?.classList.add('image-fallback');
  }, { once: true });
  return img;
}

// Tugmani "yuklanmoqda" holatiga o'tkazish
export function setBusy(button, busy, text) {
  if (!button) return;
  if (busy) { button.dataset.label = button.textContent; button.textContent = text || 'Yuborilmoqda...'; button.disabled = true; }
  else { button.textContent = button.dataset.label || button.textContent; button.disabled = false; }
}
