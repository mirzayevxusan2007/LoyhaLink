// ============================================================
// LOYHALINK — asosiy sahifa (index.html) kirish nuqtasi.
// Inline onclick o'rniga data-action atributlari ishlatiladi (CSP uchun xavfsiz).
// ============================================================
import { isConfigured } from './firebase.js';
import { $, $$, el, clean, isEmail, toast, errorText } from './utils.js';
import { initModal, openModal } from './modal.js';
import { initAuth, onUserChange, requireUser, openSignIn } from './auth.js';
import { initListings, reveal } from './listings.js';
import { openProjectForm, openProductForm, openTalentForm, interestSection } from './forms.js';
import { openDashboard } from './dashboard.js';
import { subscribeNewsletter } from './data.js';

initModal();

// Statik shablonni (<template>) nusxalash — foydalanuvchi ma'lumoti yo'q
const fromTemplate = id => document.getElementById(id).content.cloneNode(true);

function openCreateChooser() {
  openModal('LOYHALINK’da nimani boshlamoqchisiz?', fromTemplate('tpl-create'));
}

function openGuide() {
  openModal('Moliyalashtirish turlari', fromTemplate('tpl-guide'));
}

async function openContact() {
  const user = await requireUser('Savol yuborish uchun Google orqali kiring.');
  if (!user) return;
  openModal('Savol yuborish', [
    el('p', { class: 'modal-lead', text: 'LOYHALINK platformasi bo‘yicha savol yoki taklifingizni yozing.' }),
    interestSection({ col: 'platform', id: null, title: 'LOYHALINK platformasi bo‘yicha savol', ownerUid: null }, { user })
  ]);
}

const actions = {
  create: openCreateChooser,
  'new-project': openProjectForm,
  'new-product': openProductForm,
  'new-talent': openTalentForm,
  guide: openGuide,
  contact: openContact,
  dashboard: openDashboard,
  account: () => (document.body.classList.contains('signed-in') ? openDashboard() : openSignIn())
};

document.addEventListener('click', e => {
  const trigger = e.target.closest('[data-action]');
  if (!trigger) return;
  const fn = actions[trigger.dataset.action];
  if (!fn) return;
  e.preventDefault();
  $('#navLinks')?.classList.remove('open');
  Promise.resolve(fn()).catch(err => { console.error(err); toast(errorText(err)); });
});

// Sarlavhadagi "Kirish" tugmasi holati
onUserChange(user => {
  document.body.classList.toggle('signed-in', !!user);
  const btn = $('#accountBtn');
  if (btn) btn.textContent = user ? (clean(user.displayName || '', 40).split(' ')[0] || 'Profil') : 'Kirish';
});

// FAQ
$$('.faq-question').forEach(btn => btn.addEventListener('click', () => {
  const open = btn.closest('.faq-item').classList.toggle('open');
  btn.setAttribute('aria-expanded', String(open));
}));

// Mobil menyu
$('#menuToggle').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
$$('#navLinks a').forEach(a => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));

// Yangiliklarga obuna (Firestore: newsletter/{uid})
$('#newsletterForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const email = clean(new FormData(form).get('email'), 120).toLowerCase();
  if (!isEmail(email)) { toast('Email manzilni to‘g‘ri kiriting.'); return; }
  const user = await requireUser('Obuna bo‘lish uchun Google orqali kiring.');
  if (!user) return;
  try { await subscribeNewsletter(user.uid, email); form.reset(); toast('Rahmat! Obuna saqlandi.'); }
  catch (err) { toast(errorText(err)); }
});

$('#year').textContent = new Date().getFullYear();
if (!isConfigured) $('#configWarning').hidden = false;

// Statik kartalar uchun paydo bo'lish animatsiyasi
['.value-grid', '.step-grid', '.campaign-points'].forEach(sel => { const node = $(sel); if (node) reveal(node); });

initAuth();
initListings();
