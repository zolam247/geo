// Home menu: mode cards, region / timer / language chips.
import { G, $, CONTS, MODES, TIMERS, esc, fmt, getBest, getResult, saveSettings } from './state.js';
import { showResult } from './globe.js';
import { t, applyStatic } from './i18n.js';

const ICONS = {
  type: '<rect x="3" y="7" width="34" height="22" rx="4"/><path d="M9 13h2M15 13h2M21 13h2M27 13h2M9 19h2M15 19h2M21 19h2M27 19h2M12 24h16"/>',
  click: '<path d="M12 6l16 9-7 2 5 9-4 2-5-9-5 5z"/><circle cx="31" cy="30" r="4"/>',
  cap: '<path d="M20 4l3.5 8 8.5.8-6.4 5.6 1.9 8.4L20 22.4l-7.5 4.4 1.9-8.4L8 12.8l8.5-.8z"/><path d="M20 30v6M14 36h12"/>',
  flag: '<path d="M8 36V5"/><path d="M8 6c6-3 10 3 16 0s9-1 9-1v16s-3-2-9 1-10-3-16 0"/>',
};

export function renderHome() {
  applyStatic();
  $('#modes').innerHTML = MODES.map(m => {
    const b = getBest(m);
    return `<button class="mode" data-mode="${m}" aria-pressed="${G.mode === m}">
      <svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[m]}</svg>
      <b>${esc(t('m_' + m))}</b><span>${esc(t('d_' + m))}</span>
      <small>${b ? `${esc(t('best'))}: <em>${b.f}/${b.n}</em> · ${fmt(b.time)}` : esc(t('noBest'))}</small></button>`;
  }).join('');
  $('#regions').innerHTML = ['World', ...CONTS].map(r => `<button data-region="${r}" aria-pressed="${G.region === r}">${esc(r === 'World' ? t('world') : t(r))}</button>`).join('');
  $('#timers').innerHTML = TIMERS.map(m => `<button data-timer="${m}" aria-pressed="${G.timer === m}">${m ? m + ' min' : esc(t('stopwatch'))}</button>`).join('');
  const r = getResult();
  $('#globeCap').innerHTML = r ? `${esc(t('lastGame'))}: <b>${r.found.length}</b> / ${r.n} · <i>${r.missed.length} ${esc(t('missedLow'))}</i>` : esc(t('noGame'));
  showResult(r, G.region);
}

export function initHome(onPlay) {
  $('#home').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) G.mode = b.dataset.mode;
    else if (b.dataset.region) G.region = b.dataset.region;
    else if (b.dataset.timer) G.timer = +b.dataset.timer;
    else if (b.id === 'play') { onPlay(); return; }
    else return;
    saveSettings(); renderHome();
    const again = $(`#home [data-${Object.keys(b.dataset)[0]}="${Object.values(b.dataset)[0]}"]`); again && again.focus();
  });
  $('#home').addEventListener('dblclick', e => { if (e.target.closest('.mode')) onPlay(); });
}
