// ============================================================
// Modal oyna: ochish/yopish, Escape, fon bosilganda yopish, fokus tuzog'i.
// ============================================================
import { $, $$ } from './utils.js';

let lastFocus = null;
let onCloseHandler = null;

export function openModal(title, content, { wide = false, onClose = null } = {}) {
  lastFocus = document.activeElement;
  onCloseHandler = onClose;
  $('#modalTitle').textContent = title;
  $('#modalBody').replaceChildren(...[content].flat(Infinity).filter(Boolean)); // ichma-ich massivlar ham qo'llanadi
  $('#modalBox').classList.toggle('wide', wide);
  $('#modalBackdrop').classList.add('show');
  document.body.classList.add('modal-open');
  $('#modalBox').scrollTop = 0;
  setTimeout(() => $('.modal-close')?.focus(), 30);
}

export function closeModal() {
  if (!$('#modalBackdrop').classList.contains('show')) return;
  $('#modalBackdrop').classList.remove('show');
  document.body.classList.remove('modal-open');
  $('#modalBox').classList.remove('wide');
  $('#modalBody').replaceChildren();
  const fn = onCloseHandler; onCloseHandler = null;
  if (typeof fn === 'function') fn();
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
}

export const isModalOpen = () => $('#modalBackdrop').classList.contains('show');

export function initModal() {
  $('#modalBackdrop').addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
  $('.modal-close').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab' && isModalOpen()) {
      const items = $$('#modalBox button,#modalBox input,#modalBox textarea,#modalBox select,#modalBox a').filter(x => !x.disabled && x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}
