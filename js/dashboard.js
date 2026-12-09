// ============================================================
// "Mening sahifam": yuborgan e'lonlarim (holati bilan), saqlanganlar,
// menga kelgan qiziqishlar, kunlik limit va profil.
// ============================================================
import { STATUS_LABELS, TYPE_LABELS, LIMITS } from './constants.js';
import { el, fmtDate, toast, errorText, initials } from './utils.js';
import { openModal, closeModal } from './modal.js';
import { requireUser, logout } from './auth.js';
import { mySubmissions, listSaved, receivedInterests, quota, deleteOwnListing, setSaved } from './data.js';
import { findItem, openItem, refreshSaved } from './listings.js';

const pill = status => el('span', { class: `status-pill status-${status}`, text: STATUS_LABELS[status] || status });

function submissionRow(item, rerender) {
  const canDelete = item.status !== 'approved';
  return el('div', { class: 'dashboard-row' },
    el('span', { class: 'row-main' },
      el('strong', { text: item.title || item.name }),
      el('small', { text: `${TYPE_LABELS[item.col]} · ${fmtDate(item.createdAt)}` }),
      item.status === 'rejected' && item.rejectReason ? el('small', { class: 'reject-reason', text: `Sabab: ${item.rejectReason}` }) : null),
    el('span', { class: 'row-actions' }, pill(item.status),
      canDelete && el('button', { class: 'btn btn-text btn-sm', type: 'button', text: 'O‘chirish', onclick: async () => {
        if (!confirm('Bu e’lonni o‘chirasizmi?')) return;
        try { await deleteOwnListing(item); toast('E’lon o‘chirildi.'); rerender(); } catch (err) { toast(errorText(err)); }
      } })));
}

function savedRow(s, user, rerender) {
  const item = findItem(s.type, s.itemId);
  return el('div', { class: 'dashboard-row' },
    el('span', { class: 'row-main' }, el('strong', { text: s.title || '—' }),
      el('small', { text: item ? TYPE_LABELS[s.type] : `${TYPE_LABELS[s.type] || 'E’lon'} · endi mavjud emas` })),
    el('span', { class: 'row-actions' },
      item && el('button', { class: 'btn btn-light btn-sm', type: 'button', text: 'Ochish', onclick: () => openItem(item) }),
      el('button', { class: 'btn btn-text btn-sm', type: 'button', text: 'Olib tashlash', onclick: async () => {
        try { await setSaved(user.uid, { col: s.type, id: s.itemId }, false); await refreshSaved(user); rerender(); } catch (err) { toast(errorText(err)); }
      } })));
}

function interestRow(i) {
  return el('div', { class: 'dashboard-row interest-row' },
    el('span', { class: 'row-main' },
      el('strong', { text: `${i.fromName} → ${i.targetTitle}` }),
      el('small', { text: `Aloqa: ${i.contact} · ${fmtDate(i.createdAt)}` }),
      el('small', { class: 'pre-line', text: i.message })));
}

export async function openDashboard() {
  const user = await requireUser('“Mening sahifam”ni ko‘rish uchun Google orqali kiring.');
  if (!user) return;
  const render = async () => {
    openModal('Mening LOYHALINK’im', [el('p', { class: 'modal-lead', text: 'Yuklanmoqda…' })], { wide: true });
    let subs = [], saved = [], interests = [], q = { used: 0, max: LIMITS.submitPerDay };
    try {
      [subs, saved, interests, q] = await Promise.all([mySubmissions(user.uid), listSaved(user.uid), receivedInterests(user.uid), quota(user.uid)]);
    } catch (err) {
      openModal('Mening LOYHALINK’im', [el('p', { class: 'form-error', text: errorText(err) })], { wide: true });
      return;
    }
    const photo = user.photoURL ? el('img', { class: 'profile-photo', src: user.photoURL, alt: '', referrerpolicy: 'no-referrer' }) : el('span', { class: 'profile-photo', text: initials(user.displayName) });
    openModal('Mening LOYHALINK’im', [
      el('div', { class: 'dashboard-row profile-row' },
        el('span', { class: 'row-main with-photo' }, photo,
          el('span', {}, el('strong', { text: user.displayName || 'Foydalanuvchi' }), el('small', { text: user.email }))),
        el('button', { class: 'btn btn-light btn-sm', type: 'button', text: 'Chiqish', onclick: async () => { closeModal(); await logout(); } })),
      el('div', { class: 'dashboard-summary' },
        el('div', { class: 'dashboard-tile' }, el('small', { text: 'Mening e’lonlarim' }), el('strong', { text: subs.length })),
        el('div', { class: 'dashboard-tile' }, el('small', { text: 'Saqlanganlar' }), el('strong', { text: saved.length })),
        el('div', { class: 'dashboard-tile' }, el('small', { text: 'Bugungi limit' }), el('strong', { text: `${q.used}/${q.max}` }))),
      el('div', { class: 'detail-subtitle', text: 'Yuborgan e’lonlarim' }),
      subs.length ? el('div', { class: 'dashboard-list' }, subs.map(s => submissionRow(s, render)))
        : el('p', { class: 'detail-copy', text: 'Hozircha e’lon yubormagansiz. “Boshlash” tugmasi orqali loyiha, mahsulot yoki ko‘nikmangizni joylang.' }),
      el('div', { class: 'detail-subtitle', text: 'Saqlangan e’lonlar' }),
      saved.length ? el('div', { class: 'dashboard-list' }, saved.map(s => savedRow(s, user, render)))
        : el('p', { class: 'detail-copy', text: 'Hozircha saqlangan e’lon yo‘q. Kartadagi ♡ belgisini bosing.' }),
      el('div', { class: 'detail-subtitle', text: 'E’lonlarimga kelgan qiziqishlar' }),
      interests.length ? el('div', { class: 'dashboard-list' }, interests.map(interestRow))
        : el('p', { class: 'detail-copy', text: 'Hozircha qiziqish bildirilmagan.' }),
      el('div', { class: 'modal-note' }, 'Ma’lumotlaringizni o‘chirish yoki yuklab olish uchun hello@loyhalink.uz manziliga yozing. ',
        el('a', { href: 'privacy.html', text: 'Maxfiylik siyosati' }))
    ], { wide: true });
  };
  await render();
}
