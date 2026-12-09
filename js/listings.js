// ============================================================
// Ommaviy bo'limlar: Marketplace, Loyihalar, Mutaxassislar.
// Faqat status="approved" e'lonlar o'qiladi. Qidiruv, filtr, saralash,
// batafsil oyna va "saqlash" funksiyalari.
// ============================================================
import { PRODUCT_CATEGORIES, PROJECT_CATEGORIES, SUPPORT_TYPES, TALENT_SKILLS, PILOT_NOTICE } from './constants.js';
import { $, $$, el, money, fmtDate, daysLeft, initials, toast, errorText, imageEl, toDate } from './utils.js';
import { openModal } from './modal.js';
import { getUser, requireUser, onUserChange } from './auth.js';
import { fetchApproved, imageSrc, listSaved, setSaved } from './data.js';
import { interestSection } from './forms.js';

const state = {
  products: [], projects: [], talents: [],
  loaded: { products: false, projects: false, talents: false },
  errors: {},
  saved: new Set(),
  filter: { products: 'all', projects: 'all', talents: 'all' }
};
const key = item => `${item.col}_${item.id}`;
const isSaved = item => state.saved.has(key(item));
const norm = s => String(s ?? '').toLocaleLowerCase('uz');
const createdMs = x => toDate(x.createdAt)?.getTime() ?? 0;

// --- Saqlash ---
async function toggleSave(item) {
  const user = await requireUser('E’lonlarni saqlash uchun Google orqali kiring.');
  if (!user) return;
  const next = !isSaved(item);
  try {
    await setSaved(user.uid, item, next);
    next ? state.saved.add(key(item)) : state.saved.delete(key(item));
    renderAll();
    toast(next ? 'Saqlanganlarga qo‘shildi' : 'Saqlanganlardan olib tashlandi');
  } catch (err) { toast(errorText(err)); }
}

function saveButton(item) {
  const saved = isSaved(item);
  return el('button', { class: `save-btn${saved ? ' saved' : ''}`, type: 'button',
    'aria-label': saved ? 'Saqlanganlardan olib tashlash' : 'Saqlanganlarga qo‘shish',
    onclick: () => toggleSave(item), text: saved ? '♥' : '♡' });
}

const sampleBadge = item => item.isSample ? el('span', { class: 'sample-badge', text: 'NAMUNA' }) : null;

// --- Kartalar (prototip bilan bir xil sinflar) ---
function productCard(p) {
  return el('article', { class: 'product-card' },
    el('div', { class: 'card-image' }, imageEl(imageSrc(p), p.title),
      el('span', { class: 'category-label', text: PRODUCT_CATEGORIES[p.category] || 'Boshqa' }), sampleBadge(p), saveButton(p)),
    el('div', { class: 'card-content' },
      el('div', { class: 'card-meta' }, el('span', { text: p.format || 'Raqamli mahsulot' }), el('span', { text: `✦ ${p.ownerName || 'Muallif'}` })),
      el('h3', { class: 'card-title', text: p.title }),
      el('p', { class: 'card-desc clamp-3', text: p.description }),
      el('div', { class: 'card-bottom' },
        el('div', { class: 'card-price' }, money(p.price), ' ', el('small', { text: '/ ma’lumot uchun' })),
        el('button', { class: 'card-link', type: 'button', onclick: () => showProduct(p), text: 'Batafsil →' }))));
}

function deadlineText(p) {
  const left = daysLeft(p.deadline);
  if (left == null) return 'Muddat belgilanmagan';
  return left >= 0 ? `${left} kun qoldi` : 'Muddat tugagan';
}

function progressBlock(p, label = 'Namuna progressi') {
  if (typeof p.sampleProgress !== 'number') return null;
  const pct = Math.max(0, Math.min(100, p.sampleProgress));
  return [
    el('div', { class: 'progress-head' }, el('span', { text: label }), el('strong', { text: `${pct}%` })),
    el('div', { class: 'progress-track' }, el('span', { style: { width: `${pct}%` } }))
  ];
}

function projectCard(p) {
  return el('article', { class: 'project-card' },
    el('div', { class: 'card-image' }, imageEl(imageSrc(p), p.title),
      el('span', { class: 'category-label', text: PROJECT_CATEGORIES[p.category] || 'Loyiha' }), sampleBadge(p), saveButton(p)),
    el('div', { class: 'project-content' },
      el('div', { class: 'card-meta' }, el('span', { text: p.ownerName || 'Loyiha jamoasi' }), el('span', { text: deadlineText(p) })),
      el('div', { class: 'model-tag', text: SUPPORT_TYPES[p.supportType] || 'Hamkorlik' }),
      el('h3', { class: 'project-title', text: p.title }),
      el('p', { class: 'project-desc clamp-3', text: p.problem }),
      progressBlock(p),
      el('div', { class: 'project-stats' },
        el('span', {}, p.amount != null ? [el('strong', { text: money(p.amount) }), ' · ma’lumot uchun'] : 'Summa ko‘rsatilmagan'),
        el('button', { class: 'card-link', type: 'button', onclick: () => showProject(p), text: 'Loyihani ko‘rish →' }))));
}

function talentCard(t) {
  const tags = String(t.tags || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 5);
  return el('article', { class: 'talent-card' },
    el('div', { class: 'talent-avatar', text: initials(t.name) }),
    el('h3', {}, t.name, t.isSample ? el('span', { class: 'sample-inline', text: 'NAMUNA' }) : null),
    el('p', { text: TALENT_SKILLS[t.skill] || 'Mutaxassis' }),
    el('p', { class: 'talent-exp clamp-3', text: t.experience }),
    tags.length ? el('div', { class: 'talent-tags' }, tags.map(tag => el('span', { text: tag }))) : null,
    el('div', { class: 'talent-footer' }, el('span', { class: 'available', text: 'Hamkorlikka ochiq' }),
      el('button', { type: 'button', onclick: () => showTalent(t), text: 'Bog‘lanish →' })));
}

// --- Batafsil oynalar ---
function detailActions(item) {
  return el('div', { class: 'modal-actions' },
    el('button', { class: 'btn btn-light', type: 'button', onclick: async () => { await toggleSave(item); reopen(item); }, text: isSaved(item) ? '♥ Saqlangan' : '♡ Saqlash' }));
}

function interestFor(item, title) {
  return interestSection({ col: item.col, id: item.id, title, ownerUid: item.ownerUid }, {
    user: getUser(),
    onSignIn: async () => { const u = await requireUser('Qiziqish bildirish uchun Google orqali kiring.'); if (u) reopen(item); }
  });
}

function reopen(item) {
  const fresh = state[item.col].find(x => x.id === item.id) || item;
  ({ products: showProduct, projects: showProject, talents: showTalent })[item.col](fresh);
}

export function showProduct(p) {
  openModal(p.title, [
    el('div', { class: 'detail-hero' }, imageEl(imageSrc(p), p.title)),
    el('div', { class: 'detail-tags' },
      p.isSample && el('span', { class: 'detail-tag tag-sample', text: 'NAMUNA' }),
      el('span', { class: 'detail-tag', text: PRODUCT_CATEGORIES[p.category] || 'Mahsulot' }),
      el('span', { class: 'detail-tag', text: p.format || 'Raqamli mahsulot' }),
      el('span', { class: 'detail-tag', text: `Muallif: ${p.ownerName || '—'}` })),
    el('p', { class: 'detail-copy pre-line', text: p.description }),
    el('div', { class: 'detail-stat-grid' },
      el('div', { class: 'detail-stat' }, el('small', { text: 'Narx (ma’lumot uchun)' }), el('strong', { text: money(p.price) })),
      el('div', { class: 'detail-stat' }, el('small', { text: 'Format' }), el('strong', { text: p.format || '—' })),
      el('div', { class: 'detail-stat' }, el('small', { text: 'Joylangan' }), el('strong', { text: fmtDate(p.createdAt) }))),
    el('div', { class: 'modal-note' }, el('strong', { text: PILOT_NOTICE + ' ' }),
      p.isSample ? 'Bu NAMUNA e’lon — haqiqiy mahsulot emas.' : 'Xarid va fayl yetkazish ulanmagan. Muallif mualliflik huquqini tasdiqlagan; moderator e’lonni tekshirgan.'),
    detailActions(p),
    interestFor(p, p.title)
  ], { wide: true });
}

export function showProject(p) {
  openModal(p.title, [
    el('div', { class: 'detail-hero' }, imageEl(imageSrc(p), p.title)),
    el('div', { class: 'detail-tags' },
      p.isSample && el('span', { class: 'detail-tag tag-sample', text: 'NAMUNA' }),
      el('span', { class: 'detail-tag', text: PROJECT_CATEGORIES[p.category] || 'Loyiha' }),
      el('span', { class: 'detail-tag', text: SUPPORT_TYPES[p.supportType] || 'Hamkorlik' }),
      el('span', { class: 'detail-tag', text: p.ownerName || 'Loyiha jamoasi' })),
    el('div', { class: 'detail-subtitle', text: 'Muammo' }),
    el('p', { class: 'detail-copy pre-line', text: p.problem }),
    el('div', { class: 'detail-subtitle', text: 'Maqsad va kutilayotgan natija' }),
    el('p', { class: 'detail-copy pre-line', text: p.goal }),
    progressBlock(p, 'Namunaviy ko‘rsatkich (haqiqiy yig‘im emas)'),
    el('div', { class: 'detail-stat-grid' },
      el('div', { class: 'detail-stat' }, el('small', { text: 'Taxminiy summa' }), el('strong', { text: p.amount != null ? money(p.amount) : '—' })),
      el('div', { class: 'detail-stat' }, el('small', { text: 'Muddat' }), el('strong', { text: fmtDate(p.deadline) })),
      el('div', { class: 'detail-stat' }, el('small', { text: 'Holat' }), el('strong', { text: deadlineText(p) }))),
    el('div', { class: 'modal-note' }, el('strong', { text: PILOT_NOTICE + ' ' }),
      'Summa va ko‘rsatkichlar faqat ma’lumot uchun. Xayriya, investitsiya yoki to‘lov qabul qilinmaydi; qiziqish formasi pul o‘tkazmaydi.'),
    detailActions(p),
    interestFor(p, p.title)
  ], { wide: true });
}

export function showTalent(t) {
  const tags = String(t.tags || '').split(',').map(s => s.trim()).filter(Boolean);
  openModal(t.name, [
    el('div', { class: 'detail-tags' },
      t.isSample && el('span', { class: 'detail-tag tag-sample', text: 'NAMUNA' }),
      el('span', { class: 'detail-tag', text: TALENT_SKILLS[t.skill] || 'Mutaxassis' }),
      tags.map(tag => el('span', { class: 'detail-tag', text: tag }))),
    el('div', { class: 'detail-subtitle', text: 'Tajriba' }),
    el('p', { class: 'detail-copy pre-line', text: t.experience }),
    el('div', { class: 'modal-note', text: 'Mutaxassisning aloqa ma’lumotlari ommaga ko‘rsatilmaydi. Xabaringiz unga “Mening sahifam” orqali yetkaziladi.' }),
    detailActions(t),
    interestFor(t, t.name)
  ], { wide: true });
}

// --- Holat bloklari ---
function statusBlock(title, text) {
  return el('div', { class: 'empty-state' }, el('strong', { text: title }), text);
}

function loadingOrError(col) {
  if (state.errors[col]) {
    const e = state.errors[col];
    return statusBlock('Ma’lumotlarni yuklab bo‘lmadi', e.code === 'not-configured' ? 'Firebase hali sozlanmagan (js/firebase-config.js).' : errorText(e));
  }
  if (!state.loaded[col]) return statusBlock('Yuklanmoqda…', 'E’lonlar bazadan olinmoqda.');
  return null;
}

// --- Render ---
function renderProducts() {
  const grid = $('#productGrid');
  const block = loadingOrError('products');
  // Kategoriya sonlari
  $$('#productFilters [data-filter]').forEach(btn => {
    const f = btn.dataset.filter;
    const count = f === 'all' ? state.products.length : state.products.filter(p => p.category === f).length;
    const span = btn.querySelector('.filter-count');
    if (span) span.textContent = state.loaded.products ? String(count).padStart(2, '0') : '··';
  });
  if (block) { grid.replaceChildren(block); return; }
  const q = norm($('#productSearch').value.trim());
  const f = state.filter.products;
  const list = state.products.filter(p => (f === 'all' || p.category === f) &&
    norm(`${p.title} ${p.description} ${p.ownerName} ${PRODUCT_CATEGORIES[p.category]} ${p.format}`).includes(q));
  const sort = $('#productSort').value;
  if (sort === 'featured') list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || createdMs(b) - createdMs(a));
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  if (sort === 'high') list.sort((a, b) => b.price - a.price);
  if (sort === 'az') list.sort((a, b) => String(a.title).localeCompare(String(b.title), 'uz'));
  grid.replaceChildren(...(list.length ? list.map(productCard) : [statusBlock('Mahsulot topilmadi', 'Qidiruv so‘zini yoki kategoriyani o‘zgartirib ko‘ring.')]));
  reveal(grid);
}

function renderProjects() {
  const grid = $('#projectGrid');
  const block = loadingOrError('projects');
  if (block) { grid.replaceChildren(block); return; }
  const q = norm($('#projectSearch').value.trim());
  const f = state.filter.projects;
  const list = state.projects.filter(p => (f === 'all' || p.category === f) &&
    norm(`${p.title} ${p.problem} ${p.goal} ${p.ownerName} ${PROJECT_CATEGORIES[p.category]} ${SUPPORT_TYPES[p.supportType]}`).includes(q));
  const sort = $('#projectSort').value;
  const dl = p => toDate(p.deadline)?.getTime() ?? Infinity;
  if (sort === 'featured') list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || createdMs(b) - createdMs(a));
  if (sort === 'deadline') list.sort((a, b) => (dl(a) < Date.now()) - (dl(b) < Date.now()) || dl(a) - dl(b));
  if (sort === 'amount') list.sort((a, b) => (a.amount ?? Infinity) - (b.amount ?? Infinity));
  grid.replaceChildren(...(list.length ? list.map(projectCard) : [statusBlock('Loyiha topilmadi', 'Boshqa kategoriya yoki qidiruv so‘zini sinab ko‘ring.')]));
  reveal(grid);
}

function renderTalents() {
  const grid = $('#talentGrid');
  const block = loadingOrError('talents');
  if (block) { grid.replaceChildren(block); return; }
  const q = norm($('#talentSearch').value.trim());
  const f = state.filter.talents;
  const list = state.talents.filter(t => (f === 'all' || t.skill === f) &&
    norm(`${t.name} ${t.experience} ${t.tags} ${TALENT_SKILLS[t.skill]}`).includes(q))
    .sort((a, b) => createdMs(b) - createdMs(a));
  grid.replaceChildren(...(list.length ? list.map(talentCard) : [statusBlock('Mutaxassis topilmadi', 'Boshqa yo‘nalishni tanlang yoki birinchi bo‘lib profilingizni joylang.')]));
  reveal(grid);
}

export function renderAll() { renderProducts(); renderProjects(); renderTalents(); }

// Kartalarning paydo bo'lish animatsiyasi (prototipdagi effekt)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const observer = ('IntersectionObserver' in window && !reduceMotion) ? new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
}), { threshold: 0.08 }) : null;
export function reveal(root) {
  if (!observer) return;
  [...root.children].forEach((node, i) => {
    if (node.classList.contains('empty-state')) return;
    node.classList.add('reveal'); node.style.transitionDelay = `${(i % 4) * 55}ms`; observer.observe(node);
  });
}

function bindFilters(containerSel, col, render) {
  $(containerSel).addEventListener('click', e => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    $$(`${containerSel} [data-filter]`).forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    state.filter[col] = btn.dataset.filter;
    render();
  });
}

async function load(col) {
  try { state[col] = await fetchApproved(col); state.errors[col] = null; }
  catch (err) { console.warn(col, err); state.errors[col] = err; }
  state.loaded[col] = true;
}

export async function refreshListings() {
  await Promise.all(['products', 'projects', 'talents'].map(load));
  renderAll();
}

export async function refreshSaved(user) {
  state.saved = new Set();
  if (user) {
    try { (await listSaved(user.uid)).forEach(s => state.saved.add(s.key)); } catch (err) { console.warn('saved', err); }
  }
  renderAll();
}

export function initListings() {
  bindFilters('#productFilters', 'products', renderProducts);
  bindFilters('#projectFilters', 'projects', renderProjects);
  bindFilters('#talentFilters', 'talents', renderTalents);
  $('#productSearch').addEventListener('input', renderProducts);
  $('#productSort').addEventListener('change', renderProducts);
  $('#projectSearch').addEventListener('input', renderProjects);
  $('#projectSort').addEventListener('change', renderProjects);
  $('#talentSearch').addEventListener('input', renderTalents);
  onUserChange(user => refreshSaved(user));
  renderAll();
  return refreshListings();
}

// "Mening sahifam" uchun: saqlangan e'lonni joriy ro'yxatdan topish
export const findItem = (col, id) => state[col]?.find(x => x.id === id) || null;
export const openItem = item => reopen(item);
