// ============================================================
// Formalar: loyiha, mahsulot, mutaxassis profili va qiziqish bildirish.
// Barcha qiymatlar clean() orqali tozalanadi; yakuniy tekshiruv firestore.rules'da.
// ============================================================
import { STORAGE_ENABLED } from './firebase-config.js';
import { PRODUCT_CATEGORIES, PROJECT_CATEGORIES, SUPPORT_TYPES, PRODUCT_FORMATS, TALENT_SKILLS, PILOT_NOTICE, LIMITS } from './constants.js';
import { el, clean, validateImage, toast, errorText, setBusy } from './utils.js';
import { openModal, closeModal } from './modal.js';
import { requireUser } from './auth.js';
import { submitListing, submitInterest, quota } from './data.js';
import { Timestamp } from './firebase.js';

// --- Maydon yaratuvchilar ---
let fieldSeq = 0;
function field(label, control, { full = false, hint = null } = {}) {
  const id = control.id || `f${++fieldSeq}`;
  control.id = id;
  return el('div', { class: `field${full ? ' full' : ''}` }, el('label', { for: id, text: label }), control, hint && el('div', { class: 'field-hint', text: hint }));
}
const input = (name, attrs = {}) => el('input', { name, ...attrs });
const textarea = (name, attrs = {}) => el('textarea', { name, ...attrs });
function select(name, options, attrs = {}) {
  // options: { qiymat: 'Yorliq' } yoki ['qiymat', ...]
  const entries = Array.isArray(options) ? options.map(o => [o, o]) : Object.entries(options);
  return el('select', { name, ...attrs }, attrs.placeholder ? el('option', { value: '', text: attrs.placeholder }) : null,
    entries.map(([v, l]) => el('option', { value: v, text: l })));
}

// Rasm tanlash maydoni + oldindan ko'rish
function imageField(label, { required = false } = {}) {
  const preview = el('div', { class: 'image-preview', hidden: true });
  const control = input('image', { type: 'file', accept: 'image/jpeg,image/png,image/webp', required });
  control.addEventListener('change', async () => {
    preview.replaceChildren(); preview.hidden = true;
    const file = control.files?.[0];
    if (!file) return;
    const check = await validateImage(file);
    if (!check.ok) { control.value = ''; toast(check.error); return; }
    const url = URL.createObjectURL(file);
    const img = el('img', { alt: 'Tanlangan rasm' });
    img.src = url; // blob: URL — faqat brauzer ichida
    img.addEventListener('load', () => URL.revokeObjectURL(url), { once: true });
    preview.append(img); preview.hidden = false;
  });
  return el('div', { class: 'field full' }, el('label', { text: label }), control,
    el('div', { class: 'field-hint', text: 'JPG, PNG yoki WEBP · maksimal 2 MB' }), preview);
}

function formShell({ lead, fields, note, submitText, onSubmit }) {
  const error = el('p', { class: 'form-error', role: 'alert' });
  const submit = el('button', { class: 'btn btn-primary', type: 'submit', text: submitText });
  const form = el('form', { novalidate: true },
    el('div', { class: 'form-grid' }, fields),
    el('div', { class: 'modal-note' }, el('strong', { text: PILOT_NOTICE + ' ' }), note || ''),
    error,
    el('div', { class: 'modal-actions' }, el('button', { class: 'btn btn-light', type: 'button', onclick: () => closeModal(), text: 'Bekor qilish' }), submit));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    error.textContent = '';
    if (!form.checkValidity()) { form.reportValidity(); return; }
    setBusy(submit, true);
    try { await onSubmit(new FormData(form), form); }
    catch (err) { console.warn(err); error.textContent = err.userMessage || errorText(err); }
    finally { if (submit.isConnected) setBusy(submit, false); }
  });
  return [lead && el('p', { class: 'modal-lead', text: lead }), form];
}

const fail = msg => { throw Object.assign(new Error(msg), { userMessage: msg }); };

async function readImage(fd, required) {
  const file = fd.get('image');
  if (!STORAGE_ENABLED || !(file instanceof File) || !file.size) {
    if (required && STORAGE_ENABLED) fail('Muqova rasmini yuklang.');
    return null;
  }
  const check = await validateImage(file);
  if (!check.ok) fail(check.error);
  return check;
}

async function quotaLine(user) {
  const line = el('div', { class: 'quota-line', text: `Kunlik limit: ${LIMITS.submitPerDay} ta e’lon.` });
  quota(user.uid).then(q => {
    line.textContent = `Bugun yuborilgan: ${q.used} / ${q.max} ta e’lon.`;
    if (q.used >= q.max) line.classList.add('is-full');
  }).catch(() => {});
  return line;
}

function afterSubmit(kind) {
  closeModal();
  toast(`${kind} moderatsiyaga yuborildi. Holatini “Mening sahifam”da kuzating.`);
  document.dispatchEvent(new CustomEvent('ll:submitted'));
}

// --- 1) Loyiha joylash ---
export async function openProjectForm() {
  const user = await requireUser('Loyiha joylash uchun Google orqali kiring.');
  if (!user) return;
  const today = new Date(); today.setDate(today.getDate() + 1);
  const max = new Date(); max.setDate(max.getDate() + 365);
  const iso = d => d.toISOString().slice(0, 10);
  openModal('Loyihangizni joylashtiring', [
    await quotaLine(user),
    ...formShell({
      lead: 'Loyihangiz muammosi, maqsadi va kerakli yordam turini tanishtiring. Moderator tekshiruvidan so‘ng e’lon saytda ko‘rinadi.',
      fields: [
        field('Loyiha nomi *', input('title', { required: true, minlength: 3, maxlength: 90, placeholder: 'Masalan: AIRWISE — aqlli havo monitoringi' }), { full: true }),
        field('Yo‘nalish *', select('category', PROJECT_CATEGORIES, { required: true })),
        field('Qo‘llab-quvvatlash turi *', select('supportType', SUPPORT_TYPES, { required: true })),
        field('Muammo *', textarea('problem', { required: true, minlength: 20, maxlength: 1500, placeholder: 'Qanday muammoni hal qilmoqchisiz? Kimlar uchun muhim?' }), { full: true }),
        field('Maqsad va kutilayotgan natija *', textarea('goal', { required: true, minlength: 10, maxlength: 1000, placeholder: 'Masalan: 3 ta auditoriyada sinov, ma’lumotlar paneli' }), { full: true }),
        field('Taxminiy summa (so‘m, ixtiyoriy)', input('amount', { type: 'number', min: 0, max: 100000000000, step: 1, inputmode: 'numeric', placeholder: 'Masalan: 5000000' }), { hint: 'Faqat ma’lumot uchun — mablag‘ yig‘ilmaydi.' }),
        field('Muddat *', input('deadline', { type: 'date', required: true, min: iso(today), max: iso(max) })),
        field('Jamoa / muallif nomi *', input('ownerName', { required: true, maxlength: 80, value: clean(user.displayName || '', 80) })),
        field('Aloqa (telefon, Telegram yoki email) *', input('contact', { required: true, minlength: 3, maxlength: 200, value: user.email || '' }), { hint: 'Ommaga ko‘rsatilmaydi — faqat moderatorga.' }),
        STORAGE_ENABLED && imageField('Loyiha rasmi (ixtiyoriy)')
      ],
      note: 'Summa va muddat faqat ma’lumot uchun ko‘rsatiladi.',
      submitText: 'Moderatsiyaga yuborish →',
      onSubmit: async fd => {
        const title = clean(fd.get('title'), 90), problem = clean(fd.get('problem'), 1500, { multiline: true });
        const goal = clean(fd.get('goal'), 1000, { multiline: true }), ownerName = clean(fd.get('ownerName'), 80);
        const contact = clean(fd.get('contact'), 200);
        if (title.length < 3) fail('Loyiha nomi kamida 3 belgi bo‘lsin.');
        if (problem.length < 20) fail('Muammo tavsifi kamida 20 belgi bo‘lsin.');
        if (goal.length < 10) fail('Maqsad kamida 10 belgi bo‘lsin.');
        if (!ownerName) fail('Jamoa yoki muallif nomini kiriting.');
        if (contact.length < 3) fail('Aloqa ma’lumotini kiriting.');
        const category = String(fd.get('category')), supportType = String(fd.get('supportType'));
        if (!PROJECT_CATEGORIES[category] || !SUPPORT_TYPES[supportType]) fail('Yo‘nalish yoki yordam turini tanlang.');
        const rawAmount = String(fd.get('amount') || '').trim();
        const amount = rawAmount === '' ? null : Math.round(Number(rawAmount));
        if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 100000000000)) fail('Summa noto‘g‘ri.');
        const deadline = new Date(`${fd.get('deadline')}T23:59:59`);
        if (Number.isNaN(deadline.getTime()) || deadline <= new Date() || deadline > max) fail('Muddat bugundan keyingi va 1 yil ichidagi sana bo‘lsin.');
        const image = await readImage(fd, false);
        await submitListing('projects', { title, category, supportType, problem, goal, amount, deadline: Timestamp.fromDate(deadline), ownerName }, { contact, image });
        afterSubmit('Loyihangiz');
      }
    })
  ], { wide: true });
}

// --- 2) Mahsulot joylash ---
export async function openProductForm() {
  const user = await requireUser('Mahsulot joylash uchun Google orqali kiring.');
  if (!user) return;
  const rights = el('input', { type: 'checkbox', name: 'copyright', required: true, id: 'copyrightCheck' });
  openModal('Raqamli mahsulotni taklif qiling', [
    await quotaLine(user),
    ...formShell({
      lead: 'Faqat o‘zingiz yaratgan yoki tarqatish huquqiga ega bo‘lgan mahsulotni joylang.',
      fields: [
        field('Mahsulot nomi *', input('title', { required: true, minlength: 3, maxlength: 90, placeholder: 'Masalan: Startap uchun moliyaviy model' }), { full: true }),
        field('Kategoriya *', select('category', PRODUCT_CATEGORIES, { required: true })),
        field('Format *', select('format', PRODUCT_FORMATS, { required: true })),
        field('Narx (so‘m) *', input('price', { type: 'number', required: true, min: 0, max: 1000000000, step: 1, inputmode: 'numeric', placeholder: 'Masalan: 45000' }), { hint: 'Ma’lumot uchun — sotuv amalga oshirilmaydi.' }),
        field('Muallif nomi *', input('ownerName', { required: true, maxlength: 80, value: clean(user.displayName || '', 80) })),
        field('Tavsif *', textarea('description', { required: true, minlength: 20, maxlength: 1500, placeholder: 'Nima taklif qilasiz? Kimga foydali? Nimalar kiradi?' }), { full: true }),
        STORAGE_ENABLED && imageField('Muqova / preview rasmi *', { required: true }),
        el('label', { class: 'check-row field full', for: 'copyrightCheck' }, rights,
          el('span', { text: 'Tasdiqlayman: bu mahsulot muallifi menman yoki uni tarqatish uchun qonuniy huquqim bor. Uchinchi shaxslarning mualliflik huquqi buzilmaydi. *' }))
      ],
      note: 'Xarid va fayl yetkazish funksiyasi ulanmagan; qiziquvchilar siz bilan “Qiziqish bildirish” orqali bog‘lanadi.',
      submitText: 'Moderatsiyaga yuborish →',
      onSubmit: async fd => {
        const title = clean(fd.get('title'), 90), description = clean(fd.get('description'), 1500, { multiline: true });
        const ownerName = clean(fd.get('ownerName'), 80), category = String(fd.get('category')), format = String(fd.get('format'));
        const price = Math.round(Number(fd.get('price')));
        if (title.length < 3) fail('Mahsulot nomi kamida 3 belgi bo‘lsin.');
        if (description.length < 20) fail('Tavsif kamida 20 belgi bo‘lsin.');
        if (!PRODUCT_CATEGORIES[category] || !PRODUCT_FORMATS.includes(format)) fail('Kategoriya va formatni tanlang.');
        if (!Number.isFinite(price) || price < 0 || price > 1000000000) fail('Narx noto‘g‘ri.');
        if (!ownerName) fail('Muallif nomini kiriting.');
        if (fd.get('copyright') !== 'on') fail('Mualliflik huquqini tasdiqlang.');
        const image = await readImage(fd, true);
        await submitListing('products', { title, category, format, price, description, ownerName, copyrightConfirmed: true }, { image });
        afterSubmit('Mahsulotingiz');
      }
    })
  ], { wide: true });
}

// --- 3) Mutaxassis profili ---
export async function openTalentForm() {
  const user = await requireUser('Ko‘nikmangizni taklif qilish uchun Google orqali kiring.');
  if (!user) return;
  openModal('Ko‘nikmangizni taklif qiling', [
    await quotaLine(user),
    ...formShell({
      lead: 'Loyihalarga qanday yordam bera olishingizni yozing. Profil moderatsiyadan so‘ng “Mutaxassislar” bo‘limida chiqadi.',
      fields: [
        field('Ism / taxallus *', input('name', { required: true, maxlength: 60, value: clean(user.displayName || '', 60) })),
        field('Yo‘nalish (ko‘nikma) *', select('skill', TALENT_SKILLS, { required: true })),
        field('Tajriba *', textarea('experience', { required: true, minlength: 20, maxlength: 1000, placeholder: 'Qanday ishlarni bajargansiz? Qancha vaqtdan beri?' }), { full: true }),
        field('Teglar (vergul bilan, ixtiyoriy)', input('tags', { maxlength: 120, placeholder: 'Figma, Canva, Branding' }), { full: true }),
        field('Aloqa (telefon, Telegram yoki email) *', input('contact', { required: true, minlength: 3, maxlength: 200, value: user.email || '' }), { full: true, hint: 'Ommaga ko‘rsatilmaydi — qiziqish bildirganlar sizga “Mening sahifam” orqali yetib keladi.' })
      ],
      submitText: 'Profilni yuborish →',
      onSubmit: async fd => {
        const name = clean(fd.get('name'), 60), skill = String(fd.get('skill'));
        const experience = clean(fd.get('experience'), 1000, { multiline: true }), contact = clean(fd.get('contact'), 200);
        const tags = clean(fd.get('tags'), 120).split(',').map(t => t.trim()).filter(Boolean).slice(0, 5).map(t => t.slice(0, 24)).join(', ');
        if (!name) fail('Ismingizni kiriting.');
        if (!TALENT_SKILLS[skill]) fail('Yo‘nalishni tanlang.');
        if (experience.length < 20) fail('Tajriba kamida 20 belgi bo‘lsin.');
        if (contact.length < 3) fail('Aloqa ma’lumotini kiriting.');
        await submitListing('talents', { name, skill, experience, tags }, { contact });
        afterSubmit('Profilingiz');
      }
    })
  ], { wide: true });
}

// --- 4) Qiziqish bildirish (loyiha/mahsulot/mutaxassis ostida va "Savol yuborish") ---
// target: { col, id, title, ownerUid }
export function interestSection(target, { user, onSignIn } = {}) {
  const wrap = el('section', { class: 'interest-box', 'aria-label': 'Qiziqish bildirish' },
    el('div', { class: 'detail-subtitle', text: target.col === 'platform' ? 'Savolingizni yozing' : 'Qiziqish bildirish' }));
  if (!user) {
    wrap.append(el('p', { class: 'detail-copy', text: 'Qiziqish bildirish uchun Google orqali kiring. Hech qanday to‘lov olinmaydi.' }),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: onSignIn, text: 'Kirish va qiziqish bildirish →' }));
    return wrap;
  }
  const error = el('p', { class: 'form-error', role: 'alert' });
  const submit = el('button', { class: 'btn btn-primary', type: 'submit', text: 'Yuborish →' });
  const form = el('form', { novalidate: true },
    el('div', { class: 'form-grid' },
      field('Ismingiz *', input('name', { required: true, maxlength: 80, value: clean(user.displayName || '', 80) })),
      field('Aloqa (email, telefon yoki Telegram) *', input('contact', { required: true, minlength: 3, maxlength: 200, value: user.email || '' })),
      field(target.col === 'platform' ? 'Savol *' : 'Xabar *', textarea('message', { required: true, minlength: 5, maxlength: 1000, placeholder: target.col === 'platform' ? 'Savolingiz...' : 'Qanday hamkorlik yoki yordam sizni qiziqtiradi?' }), { full: true })),
    el('p', { class: 'field-hint', text: target.col === 'platform'
      ? 'Xabaringiz moderatorlarga yuboriladi.'
      : 'Ismingiz, aloqa ma’lumotingiz va xabaringiz e’lon egasi hamda moderatorlarga ko‘rinadi. Pul o‘tkazilmaydi.' }),
    error,
    el('div', { class: 'modal-actions' }, submit));
  form.addEventListener('submit', async e => {
    e.preventDefault(); error.textContent = '';
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const fd = new FormData(form);
    const name = clean(fd.get('name'), 80), contact = clean(fd.get('contact'), 200), message = clean(fd.get('message'), 1000, { multiline: true });
    if (!name || contact.length < 3 || message.length < 5) { error.textContent = 'Barcha maydonlarni to‘ldiring.'; return; }
    setBusy(submit, true);
    try {
      await submitInterest(target, { name, contact, message });
      wrap.replaceChildren(el('div', { class: 'success-box' }, el('strong', { text: 'Rahmat! Xabaringiz yuborildi.' }),
        el('span', { text: target.col === 'platform' ? 'Moderatorlar tez orada javob berishadi.' : 'E’lon egasi uni “Mening sahifam” bo‘limida ko‘radi.' })));
      toast('Qiziqishingiz yuborildi.');
    } catch (err) { console.warn(err); error.textContent = errorText(err); setBusy(submit, false); }
  });
  wrap.append(form);
  return wrap;
}

