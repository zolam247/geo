// Account panel: sign up, sign in, choose a username, manage friends.
import { G, $, esc, LOC } from './state.js';
let openProfile = () => {};
export const setProfileOpener = fn => { openProfile = fn; };
import * as online from './online.js';
import { STRIPE_LINKS, STRIPE_PORTAL_LOGIN } from './config.js';

const box = () => $('#accbox');
let tab = 'in', busy = false;

// Upsell: show Premium offers only where payment works (the Terle website) and to players who aren't Premium yet.
export const pitchPremium = () => online.available() && !online.isPremium();
export const PREMIUM_PRICE = '$5 USD / month';
export function premiumBanner(text, cta = 'Go Premium') {
  return `<div class="pbanner"><i aria-hidden="true">★</i><div><b>Terle Premium</b><span>${esc(text)}</span></div><button class="gold" data-premium>${esc(cta)}</button></div>`;
}
export function renderAccountButton() {
  const p = $('#premiumBtn');
  if (p) { p.hidden = !online.available(); p.innerHTML = online.isPremium() ? '★ Premium' : '★ <span class="plong">Premium · </span>$5/mo'; p.classList.toggle('on', online.isPremium()); }
  const b = $('#accountBtn'); if (!b) return;
  b.hidden = !online.available();
  b.textContent = online.me.profile ? '◉ ' + online.me.profile.username : online.me.user ? 'Choose a username' : 'Sign in';
}
export function openAccount(t) { if (t) tab = t; $('#acc').classList.add('on'); render(); }
const close = () => $('#acc').classList.remove('on');

async function render() {
  const m = online.me, el = box();
  if (!m.user) {
    el.innerHTML = `<h2>${tab === 'up' ? 'Create an account' : 'Sign in'}</h2>
      <p class="note">An account puts your scores on the world leaderboards, lets you follow friends and play head-to-head.</p>
      <div class="tabs"><button data-tab="in" aria-pressed="${tab === 'in'}">Sign in</button><button data-tab="up" aria-pressed="${tab === 'up'}">Create account</button></div>
      <form id="accForm" class="form">
        ${tab === 'up' ? '<label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="3–20 letters, numbers or _"></label>' : ''}
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Password<input name="password" type="password" autocomplete="${tab === 'up' ? 'new-password' : 'current-password'}" required minlength="6"></label>
        <p id="accMsg" class="note" role="status"></p>
        <div class="row"><button type="button" id="accClose">Close</button><button class="primary" type="submit">${tab === 'up' ? 'Create account' : 'Sign in'}</button></div>
      </form>
      <div class="or"><span>or</span></div><button id="google" class="wide">Continue with Google</button>`;
  } else if (!m.profile) {
    el.innerHTML = `<h2>Choose a username</h2><p class="note">This is the name other players see on leaderboards.</p>
      <form id="nameForm" class="form"><label>Username<input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}"></label>
      <p id="accMsg" class="note" role="status"></p><div class="row"><button type="button" id="accOut">Sign out</button><button class="primary" type="submit">Save</button></div></form>`;
  } else {
    const home = m.profile.home || '';
    el.innerHTML = `<h2>${esc(m.profile.username)}</h2><p class="note">${esc(m.user.email || '')} · your progress is saved to this account and syncs between devices.</p>
      <div id="h2hRec" class="note"></div><div class="row left"><button id="myProfile">View my profile</button></div>
      <div class="premiumbox ${online.isPremium() ? 'on' : ''}"><b>★ Terle Premium</b><span>${online.isPremium() ? `${esc(planName(m.profile.premium_plan))} — ${m.profile.premium_plan === 'trial' ? 'free until' : 'active until'} ${esc(new Date(m.profile.premium_until).toLocaleDateString(LOC()))}.` : 'Unlimited daily games, the daily archive and detailed stats. From $5 USD a month, cancel any time.'}</span>${online.isPremium() ? '' : '<button id="accPremium" class="primary">See plans</button>'}</div>
      <h3>Profile</h3>
      <form id="unameForm" class="form inline"><input name="u" value="${esc(m.profile.username)}" aria-label="Username" pattern="[A-Za-z0-9_]{3,20}" required><button type="submit">Rename</button></form>
      <label class="form"><span class="note">Home country — its flag is your avatar</span><select id="homeSel"><option value="">None</option>${G.C.slice().sort((a, b) => a.n.localeCompare(b.n)).map(c => `<option value="${c.id}" ${c.id === home ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label>
      <h3>Friends</h3><p class="note">Follow players by username to see who played today’s daily games.</p>
      <form id="friendForm" class="form inline"><input name="friend" placeholder="Friend’s username" aria-label="Friend’s username" required><button class="primary" type="submit">Add</button></form>
      <p id="accMsg" class="note" role="status"></p><ul id="friendList" class="flist"><li class="note">Loading…</li></ul>
      <h3>Password</h3><form id="pwForm" class="form inline"><input name="p" type="password" autocomplete="new-password" minlength="6" placeholder="New password" aria-label="New password" required><button type="submit">Change</button></form>
      <details class="danger"><summary>Delete account</summary><p class="note">This removes your account, scores, friends and saved progress from the server for good. Type <b>DELETE</b> to confirm.</p>
        ${m.profile.stripe_customer ? '<p class="note"><b>Have a subscription?</b> Cancel it first with “Manage subscription” below — deleting your account doesn’t stop the billing.</p>' : ''}
        <form id="delForm" class="form inline"><input name="d" aria-label="Type DELETE to confirm" autocomplete="off"><button type="submit" class="dangerbtn">Delete forever</button></form></details>
      ${m.profile.stripe_customer ? `<details class="billing"><summary>Manage subscription</summary><p class="note">Cancel, switch between monthly and yearly, change your card or download receipts on Stripe’s secure page.</p><div class="row left"><button id="accPortal">Open billing page</button></div></details>` : ''}
      <p class="note legal"><a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a> · <a href="refunds.html">Refunds</a></p>
      <div class="row"><button id="accOut">Sign out</button><button id="accClose" class="primary">Done</button></div>`;
    loadFriends();
    online.myH2H().then(r => { const e = $('#h2hRec'); if (e && r) e.textContent = `Head-to-head: ${r.wins} wins from ${r.played} games`; }).catch(() => {});
  }
  wire();
}
async function loadFriends() {
  const ul = $('#friendList'); if (!ul) return;
  const list = await online.follows().catch(() => []);
  ul.innerHTML = list.length ? list.map(f => `<li><button class="linkish" data-profile="${esc(f.id)}"></button><button data-unfollow="${esc(f.id)}">Remove</button></li>`).join('') : '<li class="note">No friends yet.</li>';
  ul.querySelectorAll('[data-profile]').forEach((s, i) => { s.textContent = list[i].name + ' →'; });
}
const msg = (t, bad) => { const e = $('#accMsg'); if (e) { e.textContent = t; e.classList.toggle('bad', !!bad); } };

function wire() {
  const el = box();
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
  $('#accClose') && ($('#accClose').onclick = close);
  $('#accOut') && ($('#accOut').onclick = async () => { await online.signOut(); render(); });
  $('#google') && ($('#google').onclick = async () => { try { await online.signInGoogle(); } catch (e) { msg('Google sign-in isn’t switched on for this site yet — use email for now.', true); } });
  const f = $('#accForm');
  if (f) f.onsubmit = async e => {
    e.preventDefault(); if (busy) return; busy = true;
    const d = Object.fromEntries(new FormData(f));
    try {
      if (tab === 'up') {
        const r = await online.signUp(d.email.trim(), d.password, d.username.trim());
        msg(r.needsConfirm ? 'Check your email and click the link to confirm, then sign in here.' : 'Welcome!');
        if (!r.needsConfirm) setTimeout(render, 600);
      } else { await online.signIn(d.email.trim(), d.password); msg('Signed in.'); setTimeout(render, 400); }
    } catch (err) { msg(err.message || 'Something went wrong.', true); }
    busy = false;
  };
  const nf = $('#nameForm');
  if (nf) nf.onsubmit = async e => { e.preventDefault(); try { await online.createProfile(new FormData(nf).get('username').trim()); render(); } catch (err) { msg(err.message, true); } };
  const ff = $('#friendForm');
  if (ff) ff.onsubmit = async e => {
    e.preventDefault(); const name = new FormData(ff).get('friend');
    try { const n = await online.follow(name); msg(`Now following ${n}.`); ff.reset(); loadFriends(); } catch (err) { msg(err.message, true); }
  };
  const fl = $('#friendList');
  if (fl) fl.onclick = async e => {
    const p = e.target.closest('[data-profile]'); if (p) { close(); openProfile(p.dataset.profile); return; }
    const b = e.target.closest('[data-unfollow]'); if (b) { await online.unfollow(b.dataset.unfollow); loadFriends(); }
  };
  $('#accPremium') && ($('#accPremium').onclick = openPremium);
  $('#accPortal') && ($('#accPortal').onclick = async () => {
    const b = $('#accPortal'); b.disabled = true; b.textContent = 'Opening…';
    try { location.href = await online.portalUrl(); } catch (err) { location.href = STRIPE_PORTAL_LOGIN; }
  });
  $('#myProfile') && ($('#myProfile').onclick = () => { close(); openProfile(null); });
  const uf = $('#unameForm');
  if (uf) uf.onsubmit = async e => { e.preventDefault(); try { await online.updateUsername(new FormData(uf).get('u').trim()); msg('Username changed.'); } catch (err) { msg(err.message, true); } };
  $('#homeSel') && ($('#homeSel').onchange = async e => { try { await online.setHome(e.target.value); msg('Home country saved.'); } catch (err) { msg('Couldn’t save that.', true); } });
  const pf = $('#pwForm');
  if (pf) pf.onsubmit = async e => { e.preventDefault(); try { await online.changePassword(new FormData(pf).get('p')); pf.reset(); msg('Password changed.'); } catch (err) { msg(err.message, true); } };
  const df = $('#delForm');
  if (df) df.onsubmit = async e => {
    e.preventDefault();
    if (new FormData(df).get('d').trim() !== 'DELETE') { msg('Type DELETE in capitals to confirm.', true); return; }
    try { await online.deleteAccount(); render(); } catch (err) { msg('Couldn’t delete the account: ' + (err.message || 'unknown error'), true); }
  };
}

export function initAccount() {
  $('#accountBtn').onclick = () => openAccount();
  document.addEventListener('click', e => { if (e.target.closest('[data-premium]')) { e.preventDefault(); openPremium(); } });
  $('#acc').onclick = e => { if (e.target.id === 'acc') close(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  online.onAuth(() => { renderAccountButton(); if ($('#acc').classList.contains('on')) render(); });
  renderAccountButton();
}

// Premium: three plans through Stripe Payment Links; the stripe-webhook function then marks the account.
export const planName = p => ({ trial: 'Free trial', yearly: 'Yearly plan', monthly: 'Monthly plan' })[p] || 'Premium';
const PERKS = ['Replay every daily game, unlimited', 'Play any past day from the daily archive', 'Detailed stats: your weakest countries, accuracy map and progress', '★ Premium badge on your profile'];
export function openPremium() {
  if (!online.available()) { alertBox('Premium is available on the Terle website, where you can make an account.'); return; }
  if (!online.me.profile) { openAccount('up'); setTimeout(() => { const m = $('#accMsg'); if (m) m.textContent = 'Create an account first — Premium is linked to it.'; }, 50); return; }
  if (online.isPremium()) { alertBox(`You’re Premium (${planName(online.me.profile.premium_plan)}) until ${new Date(online.me.profile.premium_until).toLocaleDateString(LOC())}. Manage it from your account.`); return; }
  const trial = !online.me.profile.trial_used;
  const plans = [
    ...(trial ? [['trial', 'Free for 7 days', 'then $50 USD / year', 'Try it free — cancel before day 7 and you pay nothing.', 'Try free']] : []),
    ['monthly', '$5 USD', 'per month', 'Cancel any time — unused days refunded.', ''],
    ['yearly', '$50 USD', 'per year', 'Two months free. Cancel any time — unused months refunded.', 'Best value'],
  ];
  $('#acc').classList.add('on');
  box().innerHTML = `<h2>★ Terle Premium</h2><ul class="perks">${PERKS.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    <div class="plans n${plans.length}">${plans.map(([k, price, per, note, tag]) => `<button class="plan${tag ? ' best' : ''}" data-plan="${k}">${tag ? `<i>${esc(tag)}</i>` : ''}<b>${esc(price)}</b><span>${esc(per)}</span><small>${esc(note)}</small></button>`).join('')}</div>
    <label class="consent"><input type="checkbox" id="planOk"><span>I understand my plan <b>renews automatically</b> until I cancel, and I agree to the <a href="terms.html" target="_blank">Terms</a> and <a href="refunds.html" target="_blank">Refund policy</a>.</span></label>
    <p class="note">Prices in US dollars, plus applicable taxes. Payment is handled by Stripe. Cancel any time from your account; a first payment cancelled within 14 days is refunded in full.</p>
    <div class="row"><button id="accClose">Not now</button></div>`;
  $('#accClose').onclick = close;
  const ok = $('#planOk');
  const sync = () => box().querySelectorAll('[data-plan]').forEach(b => b.classList.toggle('needok', !ok.checked));
  ok.onchange = sync; sync();
  box().querySelectorAll('[data-plan]').forEach(b => b.onclick = () => {
    if (!ok.checked) { const l = box().querySelector('.consent'); l.classList.remove('nudge'); void l.offsetWidth; l.classList.add('nudge'); ok.focus(); return; }
    checkout(b.dataset.plan);
  });
}
function checkout(plan) {
  const url = new URL(STRIPE_LINKS[plan]);
  url.searchParams.set('client_reference_id', online.me.user.id);
  if (online.me.user.email) url.searchParams.set('prefilled_email', online.me.user.email);
  location.href = url.toString(); // Stripe sends the player back to Terle when payment is done
}
// Back from Stripe (?premium=welcome): wait for the webhook to switch Premium on, then say hello.
export async function welcomeBack() {
  const u = new URL(location.href);
  if (u.searchParams.get('premium') !== 'welcome') return;
  u.searchParams.delete('premium'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  alertBox('Payment received — switching Premium on…');
  for (let i = 0; i < 15 && !online.isPremium(); i++) { await new Promise(r => setTimeout(r, 1500)); await online.refreshProfile().catch(() => {}); }
  if (online.isPremium()) {
    const p = online.me.profile;
    $('#acc').classList.add('on');
    box().innerHTML = `<h2>Welcome to Premium ★</h2><p class="note">${esc(planName(p.premium_plan))} — ${p.premium_plan === 'trial' ? 'free until' : 'active until'} ${esc(new Date(p.premium_until).toLocaleDateString(LOC()))}.</p>
      <ul class="perks">${PERKS.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row"><button id="accClose" class="primary">Let’s play</button></div>`;
    $('#accClose').onclick = close;
  } else alertBox('Your payment went through, but Premium hasn’t switched on yet. Reload the page in a minute — if it still isn’t there, write to us from the Terms page.');
}
function alertBox(text) {
  $('#acc').classList.add('on');
  box().innerHTML = `<h2>Terle Premium</h2><p class="note"></p><div class="row"><button id="accClose" class="primary">OK</button></div>`;
  box().querySelector('.note').textContent = text; $('#accClose').onclick = close;
}
