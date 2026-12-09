// ============================================================
// LOYHALINK — Admin panel (/admin).
// Kirish: faqat ruxsat etilgan Google email'lar. Interfeysdagi tekshiruv faqat qulaylik uchun —
// haqiqiy himoya firestore.rules / storage.rules'dagi isAdmin() funksiyasida.
// ============================================================
import { ADMIN_EMAILS } from './firebase-config.js';
import {
  auth, db, storage, isConfigured, collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where, limit,
  writeBatch, serverTimestamp, Timestamp, getCountFromServer, storageRef, deleteObject
} from './firebase.js';
import { PRODUCT_CATEGORIES, PROJECT_CATEGORIES, SUPPORT_TYPES, PRODUCT_FORMATS, TALENT_SKILLS, STATUS_LABELS, TYPE_LABELS } from './constants.js';
import { $, $$, el, clean, money, fmtDate, toDate, toast, errorText, setBusy, imageEl } from './utils.js';
import { initModal, openModal, closeModal } from './modal.js';
import { initAuth, onUserChange, openSignIn, logout } from './auth.js';
import { imageSrc } from './data.js';
import { buildSamples } from './seed-data.js';

initModal();

const LISTING_COLS = ['projects', 'products', 'talents'];
const WITH_CONTACT = new Set(['projects', 'talents']);
const state = { tab: 'stats', cache: {}, filters: { status: 'pending', search: '', type: 'all', period: 'all' } };

// ---------- Kirish nazorati ----------
function gate(title, text, withButton = false) {
  $('#panel').hidden = true;
  $('#gate').hidden = false;
  $('#gate').replaceChildren(el('div', { class: 'admin-gate-card' },
    el('div', { class: 'section-kicker', text: 'LOYHALINK · Moderatsiya' }),
    el('h1', { class: 'section-title', text: title }),
    el('p', { class: 'section-copy', text }),
    withButton && el('button', { class: 'btn btn-primary', type: 'button', onclick: () => openSignIn('Admin panelga kirish uchun ruxsat etilgan Google hisobi bilan kiring.'), text: 'Google orqali kirish →' }),
    el('a', { class: 'btn btn-text', href: 'index.html', text: '← Saytga qaytish' })));
}

async function checkAdmin(user) {
  const email = String(user.email || '').toLowerCase();
  if (ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email)) return true;
  try { return (await getDoc(doc(db, 'admins', email))).exists(); } catch { return false; }
}

onUserChange(async user => {
  $('#adminUser').replaceChildren();
  if (!isConfigured) return gate('Firebase sozlanmagan', 'js/firebase-config.js fayliga konfiguratsiyani joylang (docs/QOLLANMA.md).');
  if (!user) return gate('Admin panel', 'Bu bo‘lim faqat moderatorlar uchun. Ruxsat etilgan Google hisobi bilan kiring.', true);
  $('#adminUser').append(el('span', { text: user.email }),
    el('button', { class: 'btn btn-light btn-sm', type: 'button', onclick: () => logout(), text: 'Chiqish' }));
  if (!user.emailVerified) return gate('Ruxsat yo‘q', 'Email manzilingiz tasdiqlanmagan.');
  if (!(await checkAdmin(user))) return gate('Ruxsat yo‘q', `${user.email} admin ro‘yxatida yo‘q. Firestore’dagi “admins” kolleksiyasiga shu email nomli hujjat qo‘shing (docs/QOLLANMA.md, 8-qadam).`);
  $('#gate').hidden = true;
  $('#panel').hidden = false;
  state.cache = {};
  showTab(state.tab);
});

// ---------- Tablar ----------
$$('.admin-tabs [data-tab]').forEach(btn => btn.addEventListener('click', () => showTab(btn.dataset.tab)));

function showTab(tab) {
  state.tab = tab;
  $$('.admin-tabs [data-tab]').forEach(b => { b.classList.toggle('active', b.dataset.tab === tab); b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
  if (tab === 'stats') return renderStats();
  state.filters = { status: LISTING_COLS.includes(tab) ? 'pending' : 'all', search: '', type: 'all', period: 'all' };
  renderToolbar(tab);
  loadAndRender(tab);
}

async function loadCol(col, force = false) {
  if (state.cache[col] && !force) return state.cache[col];
  const snap = await getDocs(query(collection(db, col), limit(1000)));
  state.cache[col] = snap.docs.map(d => ({ id: d.id, col, ...d.data() }))
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));
  return state.cache[col];
}

async function loadAndRender(tab, force = false) {
  $('#adminList').replaceChildren(el('div', { class: 'empty-state', text: 'Yuklanmoqda…' }));
  try { await loadCol(tab, force); renderList(); }
  catch (err) { console.error(err); $('#adminList').replaceChildren(el('div', { class: 'empty-state' }, el('strong', { text: 'Yuklab bo‘lmadi' }), errorText(err))); }
}

// ---------- Statistika ----------
async function renderStats() {
  const box = $('#adminContent');
  box.replaceChildren(el('div', { class: 'empty-state', text: 'Statistika hisoblanmoqda…' }));
  const count = q => getCountFromServer(q).then(s => s.data().count).catch(() => '—');
  const byStatus = (col, status) => count(query(collection(db, col), where('status', '==', status)));
  try {
    const [users, interests, ...rest] = await Promise.all([
      count(collection(db, 'users')), count(collection(db, 'interests')),
      ...LISTING_COLS.flatMap(col => ['pending', 'approved', 'rejected'].map(s => byStatus(col, s)))
    ]);
    const n = (col, s) => rest[LISTING_COLS.indexOf(col) * 3 + ['pending', 'approved', 'rejected'].indexOf(s)];
    const sum = s => LISTING_COLS.reduce((acc, c) => acc + (Number(n(c, s)) || 0), 0);
    const tile = (label, value, hint) => el('div', { class: 'dashboard-tile' }, el('small', { text: label }), el('strong', { text: value }), hint && el('span', { class: 'tile-hint', text: hint }));
    box.replaceChildren(
      el('div', { class: 'admin-stats' },
        tile('Foydalanuvchilar', users),
        tile('Kutilmoqda (pending)', sum('pending'), 'Moderatsiya navbati'),
        tile('Tasdiqlangan', sum('approved')),
        tile('Rad etilgan', sum('rejected')),
        tile('Qiziqishlar', interests)),
      el('table', { class: 'admin-table' },
        el('thead', {}, el('tr', {}, ['Bo‘lim', 'Kutilmoqda', 'Tasdiqlangan', 'Rad etilgan'].map(h => el('th', { text: h })))),
        el('tbody', {}, LISTING_COLS.map(col => el('tr', {},
          el('td', {}, el('button', { class: 'link-btn', type: 'button', onclick: () => showTab(col), text: TYPE_LABELS[col] + 'lar' })),
          el('td', { text: n(col, 'pending') }), el('td', { text: n(col, 'approved') }), el('td', { text: n(col, 'rejected') }))))),
      samplesPanel());
  } catch (err) { box.replaceChildren(el('div', { class: 'empty-state', text: errorText(err) })); }
}

// ---------- NAMUNA e'lonlar (terminalsiz, telefondan ham) ----------
function samplesPanel() {
  const addBtn = el('button', { class: 'btn btn-primary btn-sm', type: 'button', text: 'NAMUNA e‘lonlarni qo‘shish' });
  const delBtn = el('button', { class: 'btn btn-text btn-sm danger', type: 'button', text: 'NAMUNA e‘lonlarni o‘chirish' });
  addBtn.onclick = () => addSamples(addBtn);
  delBtn.onclick = () => removeSamples(delBtn);
  return el('div', { class: 'admin-samples' },
    el('h3', { text: 'NAMUNA e‘lonlar' }),
    el('p', { class: 'muted', text: 'Saytni bo‘sh ko‘rsatmaslik uchun 16 ta namuna (mahsulot, loyiha, mutaxassis) qo‘shiladi. Ular “NAMUNA” belgisi bilan chiqadi va istalgan vaqtda o‘chiriladi.' }),
    el('div', { class: 'admin-actions' }, addBtn, delBtn));
}

async function addSamples(button) {
  setBusy(button, true);
  try {
    const samples = buildSamples({
      now: () => serverTimestamp(),
      daysFromNow: d => Timestamp.fromDate(new Date(Date.now() + d * 86400000))
    });
    const batch = writeBatch(db);
    for (const { col, id, data } of samples) batch.set(doc(db, col, id), data);
    await batch.commit();
    state.cache = {};
    toast(`${samples.length} ta NAMUNA e‘lon qo‘shildi`);
    renderStats();
  } catch (err) { toast(errorText(err), 'error'); }
  finally { setBusy(button, false); }
}

async function removeSamples(button) {
  if (!confirm('Barcha NAMUNA e‘lonlar o‘chirilsinmi?')) return;
  setBusy(button, true);
  try {
    let total = 0;
    for (const col of LISTING_COLS) {
      const snap = await getDocs(query(collection(db, col), where('isSample', '==', true)));
      const batch = writeBatch(db);
      snap.forEach(d => batch.delete(d.ref));
      if (!snap.empty) await batch.commit();
      total += snap.size;
    }
    state.cache = {};
    toast(`${total} ta NAMUNA e‘lon o‘chirildi`);
    renderStats();
  } catch (err) { toast(errorText(err), 'error'); }
  finally { setBusy(button, false); }
}

// ---------- Filtrlar paneli ----------
function renderToolbar(tab) {
  const search = el('input', { type: 'search', placeholder: tab === 'users' ? 'Ism yoki email...' : 'Qidirish...', 'aria-label': 'Qidirish' });
  search.addEventListener('input', () => { state.filters.search = search.value; renderList(); });
  const sel = (key, options, label) => {
    const s = el('select', { class: 'select-field', 'aria-label': label }, Object.entries(options).map(([v, l]) => el('option', { value: v, text: l })));
    s.value = state.filters[key];
    s.addEventListener('change', () => { state.filters[key] = s.value; renderList(); });
    return s;
  };
  const controls = [el('label', { class: 'search-field' }, search)];
  if (LISTING_COLS.includes(tab)) controls.push(sel('status', { pending: 'Kutilmoqda', approved: 'Tasdiqlangan', rejected: 'Rad etilgan', all: 'Barchasi' }, 'Holat'));
  if (tab === 'interests') controls.push(sel('type', { all: 'Barcha turlar', projects: 'Loyihalar', products: 'Mahsulotlar', talents: 'Mutaxassislar', platform: 'Platforma savollari' }, 'Tur'));
  if (tab === 'interests' || tab === 'users') controls.push(sel('period', { all: 'Barcha vaqt', 7: 'Oxirgi 7 kun', 30: 'Oxirgi 30 kun' }, 'Davr'));
  controls.push(el('button', { class: 'btn btn-light', type: 'button', onclick: () => loadAndRender(tab, true), text: 'Yangilash ↻' }));
  $('#adminContent').replaceChildren(el('div', { class: 'toolbar admin-toolbar' }, controls), el('div', { id: 'adminList', class: 'admin-list' }));
}

const norm = s => String(s ?? '').toLocaleLowerCase('uz');
function inPeriod(item, field) {
  if (state.filters.period === 'all') return true;
  const d = toDate(item[field]);
  return d && Date.now() - d.getTime() <= Number(state.filters.period) * 86400000;
}

function renderList() {
  const tab = state.tab, list = $('#adminList');
  if (!list) return;
  const items = state.cache[tab] || [];
  const q = norm(state.filters.search.trim());
  let rows;
  if (LISTING_COLS.includes(tab)) {
    rows = items.filter(i => (state.filters.status === 'all' || i.status === state.filters.status)
      && norm(`${i.title || i.name} ${i.ownerName || ''} ${i.problem || i.description || i.experience || ''}`).includes(q)).map(listingRow);
  } else if (tab === 'interests') {
    rows = items.filter(i => (state.filters.type === 'all' || i.targetType === state.filters.type) && inPeriod(i, 'createdAt')
      && norm(`${i.fromName} ${i.fromEmail} ${i.contact} ${i.message} ${i.targetTitle}`).includes(q)).map(interestRow);
  } else {
    rows = items.filter(u => inPeriod(u, 'createdAt') && norm(`${u.name} ${u.email}`).includes(q)).map(userRow);
  }
  list.replaceChildren(el('div', { class: 'admin-count', text: `${rows.length} ta yozuv` }),
    ...(rows.length ? rows : [el('div', { class: 'empty-state', text: 'Hech narsa topilmadi.' })]));
}

const pill = s => el('span', { class: `status-pill status-${s}`, text: STATUS_LABELS[s] || s });

function metaLine(i) {
  if (i.col === 'projects') return `${PROJECT_CATEGORIES[i.category] || '—'} · ${SUPPORT_TYPES[i.supportType] || '—'} · ${i.amount != null ? money(i.amount) : 'summa yo‘q'} · muddat ${fmtDate(i.deadline)}`;
  if (i.col === 'products') return `${PRODUCT_CATEGORIES[i.category] || '—'} · ${i.format} · ${money(i.price)}`;
  return `${TALENT_SKILLS[i.skill] || '—'}${i.tags ? ' · ' + i.tags : ''}`;
}

function listingRow(i) {
  return el('article', { class: 'admin-row' },
    el('div', { class: 'admin-row-main' },
      el('div', { class: 'admin-row-title' }, el('strong', { text: i.title || i.name }), pill(i.status), i.isSample && el('span', { class: 'sample-inline', text: 'NAMUNA' })),
      el('small', { text: metaLine(i) }),
      el('small', { text: `${i.ownerName || i.name || '—'} · ${fmtDate(i.createdAt)}` }),
      i.status === 'rejected' && i.rejectReason && el('small', { class: 'reject-reason', text: `Rad sababi: ${i.rejectReason}` })),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-light btn-sm', type: 'button', onclick: () => viewListing(i), text: 'Ko‘rish' }),
      i.status !== 'approved' && el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: e => approve(i, e.currentTarget), text: 'Tasdiqlash' }),
      i.status !== 'rejected' && el('button', { class: 'btn btn-light btn-sm', type: 'button', onclick: () => rejectDialog(i), text: 'Rad etish' }),
      el('button', { class: 'btn btn-light btn-sm', type: 'button', onclick: () => editDialog(i), text: 'Tahrirlash' }),
      el('button', { class: 'btn btn-text btn-sm danger', type: 'button', onclick: () => removeListing(i), text: 'O‘chirish' })));
}

function interestRow(i) {
  return el('article', { class: 'admin-row' },
    el('div', { class: 'admin-row-main' },
      el('div', { class: 'admin-row-title' }, el('strong', { text: i.fromName }), el('span', { class: 'status-pill', text: TYPE_LABELS[i.targetType] || i.targetType })),
      el('small', { text: `→ ${i.targetTitle}` }),
      el('small', { text: `Aloqa: ${i.contact} · ${i.fromEmail} · ${fmtDate(i.createdAt)}` }),
      el('p', { class: 'admin-message pre-line', text: i.message })),
    el('div', { class: 'row-actions' },
      el('button', { class: 'btn btn-text btn-sm danger', type: 'button', text: 'O‘chirish', onclick: async () => {
        if (!confirm('Bu qiziqish yozuvini o‘chirasizmi?')) return;
        try { const b = writeBatch(db); b.delete(doc(db, 'interests', i.id)); await b.commit(); state.cache.interests = state.cache.interests.filter(x => x.id !== i.id); renderList(); toast('O‘chirildi.'); }
        catch (err) { toast(errorText(err)); }
      } })));
}

function userRow(u) {
  return el('article', { class: 'admin-row' },
    el('div', { class: 'admin-row-main with-photo' },
      u.photoURL ? el('img', { class: 'profile-photo', src: u.photoURL, alt: '', referrerpolicy: 'no-referrer' }) : el('span', { class: 'profile-photo', text: (u.name || '?')[0] }),
      el('div', { class: 'admin-row-main' },
        el('strong', { text: u.name || '(ismsiz)' }),
        el('small', { text: u.email }),
        el('small', { text: `Ro‘yxatdan o‘tgan: ${fmtDate(u.createdAt)} · Oxirgi kirish: ${fmtDate(u.lastLoginAt)} · Rozilik: ${u.consentVersion || '—'}` }))));
}

// ---------- Amallar ----------
function patchCache(item, changes) {
  const list = state.cache[item.col] || [];
  const idx = list.findIndex(x => x.id === item.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...changes };
}

async function setStatus(item, status, rejectReason = null) {
  const changes = { status, rejectReason, reviewedAt: serverTimestamp(), reviewedBy: auth.currentUser.email.toLowerCase() };
  await updateDoc(doc(db, item.col, item.id), changes);
  patchCache(item, { ...changes, reviewedAt: Timestamp.now() });
  renderList();
}

async function approve(item, button) {
  setBusy(button, true, '...');
  try { await setStatus(item, 'approved'); toast('Tasdiqlandi — e’lon saytda ko‘rinadi.'); }
  catch (err) { toast(errorText(err)); setBusy(button, false); }
}

function rejectDialog(item) {
  const reason = el('textarea', { id: 'rejectReason', required: true, minlength: 3, maxlength: 500, placeholder: 'Masalan: Tavsif yetarli emas, mualliflik huquqi tasdiqlanmagan...' });
  const error = el('p', { class: 'form-error', role: 'alert' });
  const submit = el('button', { class: 'btn btn-primary', type: 'submit', text: 'Rad etish' });
  const form = el('form', {},
    el('p', { class: 'modal-lead', text: `“${item.title || item.name}” — foydalanuvchi sababni “Mening sahifam”da ko‘radi.` }),
    el('div', { class: 'field' }, el('label', { for: 'rejectReason', text: 'Rad etish sababi *' }), reason), error,
    el('div', { class: 'modal-actions' }, el('button', { class: 'btn btn-light', type: 'button', onclick: () => closeModal(), text: 'Bekor qilish' }), submit));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const text = clean(reason.value, 500, { multiline: true });
    if (text.length < 3) { error.textContent = 'Sababni yozing (kamida 3 belgi).'; return; }
    setBusy(submit, true);
    try { await setStatus(item, 'rejected', text); closeModal(); toast('Rad etildi.'); }
    catch (err) { error.textContent = errorText(err); setBusy(submit, false); }
  });
  openModal('Rad etish', form);
}

async function readPrivate(item) {
  if (!WITH_CONTACT.has(item.col)) return null;
  try { const s = await getDoc(doc(db, item.col, item.id, 'private', 'info')); return s.exists() ? s.data().contact : null; }
  catch { return null; }
}

async function viewListing(i) {
  const [contact, owner] = await Promise.all([
    readPrivate(i),
    i.ownerUid ? getDoc(doc(db, 'users', i.ownerUid)).then(s => (s.exists() ? s.data() : null)).catch(() => null) : null
  ]);
  const row = (label, value) => value != null && value !== '' ? el('div', { class: 'kv' }, el('small', { text: label }), el('span', { class: 'pre-line', text: value })) : null;
  openModal(i.title || i.name, [
    (i.imagePath || i.imageUrl) && el('div', { class: 'detail-hero' }, imageEl(imageSrc(i), i.title)),
    el('div', { class: 'detail-tags' }, pill(i.status), el('span', { class: 'detail-tag', text: TYPE_LABELS[i.col] })),
    el('div', { class: 'kv-list' },
      row('Nomi', i.title || i.name),
      row('Ma’lumot', metaLine(i)),
      row('Muammo', i.problem), row('Maqsad', i.goal), row('Tavsif', i.description), row('Tajriba', i.experience),
      row('Mualliflik huquqi', i.col === 'products' ? (i.copyrightConfirmed ? 'Tasdiqlangan ✓' : 'Tasdiqlanmagan') : null),
      row('Muallif / jamoa', i.ownerName),
      row('Aloqa (yopiq)', contact),
      row('Egasining hisobi', owner ? `${owner.name} · ${owner.email}` : i.ownerUid),
      row('Yuborilgan', fmtDate(i.createdAt)),
      row('Rad sababi', i.rejectReason),
      row('Ko‘rib chiqdi', i.reviewedBy ? `${i.reviewedBy} · ${fmtDate(i.reviewedAt)}` : null)),
    el('div', { class: 'modal-actions' },
      i.status !== 'approved' && el('button', { class: 'btn btn-primary', type: 'button', onclick: async e => { await approve(i, e.currentTarget); closeModal(); }, text: 'Tasdiqlash' }),
      i.status !== 'rejected' && el('button', { class: 'btn btn-light', type: 'button', onclick: () => rejectDialog(i), text: 'Rad etish' }),
      el('button', { class: 'btn btn-light', type: 'button', onclick: () => editDialog(i), text: 'Tahrirlash' }))
  ], { wide: true });
}

// Tahrirlash formasi (turga qarab maydonlar)
async function editDialog(i) {
  const contact = await readPrivate(i);
  const f = (label, control, full = false) => { control.id = `e_${control.name}`; return el('div', { class: `field${full ? ' full' : ''}` }, el('label', { for: control.id, text: label }), control); };
  const inp = (name, value, attrs = {}) => el('input', { name, value: value ?? '', ...attrs });
  const area = (name, value, max) => { const t = el('textarea', { name, maxlength: max }); t.value = value ?? ''; return t; };
  const sel = (name, options, value) => { const s = el('select', { name }, (Array.isArray(options) ? options.map(o => [o, o]) : Object.entries(options)).map(([v, l]) => el('option', { value: v, text: l }))); s.value = value; return s; };
  let fields;
  if (i.col === 'projects') {
    fields = [f('Nomi', inp('title', i.title, { maxlength: 90 }), true), f('Yo‘nalish', sel('category', PROJECT_CATEGORIES, i.category)), f('Yordam turi', sel('supportType', SUPPORT_TYPES, i.supportType)),
      f('Muammo', area('problem', i.problem, 1500), true), f('Maqsad', area('goal', i.goal, 1000), true),
      f('Summa (so‘m)', inp('amount', i.amount, { type: 'number', min: 0 })), f('Muddat', inp('deadline', toDate(i.deadline)?.toISOString().slice(0, 10), { type: 'date' })),
      f('Jamoa nomi', inp('ownerName', i.ownerName, { maxlength: 80 })), f('Aloqa (yopiq)', inp('contact', contact, { maxlength: 200 }))];
  } else if (i.col === 'products') {
    fields = [f('Nomi', inp('title', i.title, { maxlength: 90 }), true), f('Kategoriya', sel('category', PRODUCT_CATEGORIES, i.category)), f('Format', sel('format', PRODUCT_FORMATS, i.format)),
      f('Narx (so‘m)', inp('price', i.price, { type: 'number', min: 0 })), f('Muallif', inp('ownerName', i.ownerName, { maxlength: 80 })), f('Tavsif', area('description', i.description, 1500), true)];
  } else {
    fields = [f('Ism', inp('name', i.name, { maxlength: 60 })), f('Yo‘nalish', sel('skill', TALENT_SKILLS, i.skill)), f('Tajriba', area('experience', i.experience, 1000), true),
      f('Teglar', inp('tags', i.tags, { maxlength: 120 }), true), f('Aloqa (yopiq)', inp('contact', contact, { maxlength: 200 }), true)];
  }
  const error = el('p', { class: 'form-error', role: 'alert' });
  const submit = el('button', { class: 'btn btn-primary', type: 'submit', text: 'Saqlash' });
  const form = el('form', {}, el('div', { class: 'form-grid' }, fields), error,
    el('div', { class: 'modal-actions' }, el('button', { class: 'btn btn-light', type: 'button', onclick: () => closeModal(), text: 'Bekor qilish' }), submit));
  form.addEventListener('submit', async e => {
    e.preventDefault(); error.textContent = '';
    const fd = new FormData(form);
    const t = (k, max, ml = false) => clean(fd.get(k), max, { multiline: ml });
    let changes;
    if (i.col === 'projects') {
      const amountRaw = String(fd.get('amount') || '').trim();
      const dl = new Date(`${fd.get('deadline')}T23:59:59`);
      changes = { title: t('title', 90), category: String(fd.get('category')), supportType: String(fd.get('supportType')), problem: t('problem', 1500, true), goal: t('goal', 1000, true),
        amount: amountRaw === '' ? null : Math.max(0, Math.round(Number(amountRaw)) || 0), ownerName: t('ownerName', 80) };
      if (!Number.isNaN(dl.getTime())) changes.deadline = Timestamp.fromDate(dl);
    } else if (i.col === 'products') {
      changes = { title: t('title', 90), category: String(fd.get('category')), format: String(fd.get('format')), price: Math.max(0, Math.round(Number(fd.get('price'))) || 0), ownerName: t('ownerName', 80), description: t('description', 1500, true) };
    } else {
      changes = { name: t('name', 60), skill: String(fd.get('skill')), experience: t('experience', 1000, true), tags: t('tags', 120) };
    }
    if (!(changes.title ?? changes.name)) { error.textContent = 'Nomi bo‘sh bo‘lmasin.'; return; }
    setBusy(submit, true);
    try {
      await updateDoc(doc(db, i.col, i.id), { ...changes, updatedAt: serverTimestamp() });
      const newContact = WITH_CONTACT.has(i.col) ? t('contact', 200) : null;
      if (newContact && newContact !== contact && newContact.length >= 3) await setDoc(doc(db, i.col, i.id, 'private', 'info'), { contact: newContact });
      patchCache(i, changes);
      closeModal(); renderList(); toast('Saqlandi.');
    } catch (err) { error.textContent = errorText(err); setBusy(submit, false); }
  });
  openModal(`Tahrirlash: ${i.title || i.name}`, form, { wide: true });
}

async function removeListing(i) {
  if (!confirm(`“${i.title || i.name}” butunlay o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`)) return;
  try {
    const b = writeBatch(db);
    if (WITH_CONTACT.has(i.col)) b.delete(doc(db, i.col, i.id, 'private', 'info'));
    b.delete(doc(db, i.col, i.id));
    await b.commit();
    if (i.imagePath && storage) await deleteObject(storageRef(storage, i.imagePath)).catch(err => console.warn('rasm:', err?.code));
    state.cache[i.col] = (state.cache[i.col] || []).filter(x => x.id !== i.id);
    renderList(); toast('O‘chirildi.');
  } catch (err) { toast(errorText(err)); }
}

initAuth();
