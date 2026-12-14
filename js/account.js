// Account panel: sign up, sign in, choose a username, manage friends.
import { $, esc } from './state.js';
import * as online from './online.js';

const box = () => $('#accbox');
let tab = 'in', busy = false;

export function renderAccountButton() {
  const b = $('#accountBtn'); if (!b) return;
  b.hidden = !online.available();
  b.textContent = online.me.profile ? '👤 ' + online.me.profile.username : online.me.user ? 'Choose a username' : 'Sign in';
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
    el.innerHTML = `<h2>${esc(m.profile.username)}</h2><p class="note">${esc(m.user.email || '')}</p>
      <div id="h2hRec" class="note"></div>
      <h3>Friends</h3><p class="note">Follow players by username to compare daily mystery results.</p>
      <form id="friendForm" class="form inline"><input name="friend" placeholder="Friend’s username" aria-label="Friend’s username" required><button class="primary" type="submit">Add</button></form>
      <p id="accMsg" class="note" role="status"></p><ul id="friendList" class="flist"><li class="note">Loading…</li></ul>
      <div class="row"><button id="accOut">Sign out</button><button id="accClose" class="primary">Done</button></div>`;
    loadFriends();
    online.myH2H().then(r => { const e = $('#h2hRec'); if (e && r) e.textContent = `Head-to-head: ${r.wins} wins from ${r.played} games`; }).catch(() => {});
  }
  wire();
}
async function loadFriends() {
  const ul = $('#friendList'); if (!ul) return;
  const list = await online.follows().catch(() => []);
  ul.innerHTML = list.length ? list.map(f => `<li><span></span><button data-unfollow="${esc(f.id)}">Remove</button></li>`).join('') : '<li class="note">No friends yet.</li>';
  ul.querySelectorAll('li span').forEach((s, i) => { s.textContent = list[i].name; });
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
  if (fl) fl.onclick = async e => { const b = e.target.closest('[data-unfollow]'); if (b) { await online.unfollow(b.dataset.unfollow); loadFriends(); } };
}

export function initAccount() {
  $('#accountBtn').onclick = () => openAccount();
  $('#acc').onclick = e => { if (e.target.id === 'acc') close(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  online.onAuth(() => { renderAccountButton(); if ($('#acc').classList.contains('on')) render(); });
  renderAccountButton();
}
