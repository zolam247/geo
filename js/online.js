// Accounts and shared data on the public site, through Supabase.
// On claude.ai the page cannot reach Supabase, so everything here stays switched off there.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { store, fixBest } from './state.js';

export let sb = null;          // the Supabase client, or null when online features are off
export const me = { user: null, profile: null };
const listeners = new Set();
export const onAuth = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(fn => { try { fn(me); } catch (e) { console.error(e); } });

export const available = () => !!sb;

export async function initOnline() {
  if (window.claude || !window.supabase || !SUPABASE_URL) return false;
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  sb.auth.onAuthStateChange((_event, session) => { setTimeout(() => setUser(session?.user || null), 0); });
  const { data } = await sb.auth.getSession();
  await setUser(data.session?.user || null);
  return true;
}

async function setUser(user) {
  if ((user?.id || null) === (me.user?.id || null) && me.profile) { me.user = user; return; }
  me.user = user; me.profile = null;
  if (user) {
    const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    me.profile = data;
    if (!data && user.user_metadata?.username) { try { await createProfile(user.user_metadata.username); } catch (e) { /* asked again in the account panel */ } }
    if (me.profile) { uploadLocalBests(); await syncDown().catch(e => console.warn('sync', e)); await pullPlays().catch(() => {}); }
  }
  emit();
}

export async function refreshProfile() {
  if (!sb || !me.user) return;
  const { data } = await sb.from('profiles').select('*').eq('id', me.user.id).maybeSingle();
  if (data) { me.profile = data; emit(); }
}
// A link to Stripe's billing portal for this player (cancel, switch plan, change card).
export async function portalUrl() {
  const { data, error } = await sb.functions.invoke('stripe-portal', { body: { returnUrl: location.origin + location.pathname } });
  if (error || !data?.url) throw new Error(data?.error || error?.message || 'Could not open the billing page');
  return data.url;
}

/* ---------- account ---------- */
export const validName = n => /^[A-Za-z0-9_]{3,20}$/.test(n);
export async function nameTaken(n) {
  const { data } = await sb.from('profiles').select('id').ilike('username', n).limit(1);
  return !!(data && data.length);
}
export async function signUp(email, password, username) {
  if (!validName(username)) throw new Error('Usernames are 3–20 letters, numbers or _.');
  if (await nameTaken(username)) throw new Error('That username is taken.');
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
  return { needsConfirm: !data.session };
}
export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signInGoogle() {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}
export async function signOut() { await sb.auth.signOut(); }
export async function createProfile(username) {
  if (!validName(username)) throw new Error('Usernames are 3–20 letters, numbers or _.');
  const { data, error } = await sb.from('profiles').insert({ id: me.user.id, username }).select('*').single();
  if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : error.message);
  me.profile = data; emit(); uploadLocalBests(); syncDown().catch(() => {});
}

/* ---------- scores ---------- */
export async function submitOnline(board, rec) {
  if (!sb || !me.profile) return;
  const { data: old } = await sb.from('scores').select('value, seconds').eq('user_id', me.user.id).eq('board', board).maybeSingle();
  if (old && (old.value > rec.v || (old.value === rec.v && old.seconds <= rec.t))) return;
  await sb.from('scores').upsert({ user_id: me.user.id, board, value: rec.v, total: rec.n || 0, seconds: rec.t || 0, updated_at: new Date().toISOString() });
}
// first sign-in on this browser: send the best scores already saved here
async function uploadLocalBests() {
  const flagKey = 'uploaded:' + me.user.id;
  if (store.get(flagKey, false)) return;
  const best = store.get('best', {});
  for (const [board, rec] of Object.entries(best)) { try { await submitOnline(board, rec); } catch (e) { /* skip */ } }
  store.set(flagKey, true);
}
export async function topScores(board, limit = 10) {
  const { data, error } = await sb.from('scores').select('user_id, value, total, seconds, profiles(username)')
    .eq('board', board).order('value', { ascending: false }).order('seconds', { ascending: true }).limit(limit);
  if (error) throw error;
  return data.map(r => ({ id: r.user_id, v: r.value, n: r.total, t: r.seconds, name: r.profiles?.username || 'Someone' }));
}

/* ---------- friends & daily ---------- */
export async function follows() {
  if (!me.profile) return [];
  const { data } = await sb.from('follows').select('followee, profiles!follows_followee_fkey(username)').eq('follower', me.user.id);
  return (data || []).map(r => ({ id: r.followee, name: r.profiles?.username || '?' }));
}
export async function follow(username) {
  const { data } = await sb.from('profiles').select('id, username').ilike('username', username.trim()).maybeSingle();
  if (!data) throw new Error(`No player called “${username.trim()}”.`);
  if (data.id === me.user.id) throw new Error('That’s you!');
  const { error } = await sb.from('follows').insert({ follower: me.user.id, followee: data.id });
  if (error && error.code !== '23505') throw error;
  return data.username;
}
export async function unfollow(id) { await sb.from('follows').delete().eq('follower', me.user.id).eq('followee', id); }
export async function submitDaily(day, guesses, won, grid) {
  if (!sb || !me.profile || !guesses) return;
  await sb.from('daily_results').upsert({ user_id: me.user.id, day, guesses, won, grid }, { onConflict: 'user_id,day', ignoreDuplicates: true });
}
export async function friendsDaily(day) {
  const list = await follows(), ids = [me.user.id, ...list.map(f => f.id)];
  const { data } = await sb.from('daily_plays').select('user_id, mode').eq('day', day).in('user_id', ids);
  const by = {}; for (const r of data || []) by[r.user_id] = (by[r.user_id] || 0) + 1;
  return [{ id: me.user.id, name: me.profile.username, me: true }, ...list].map(p => ({ ...p, played: by[p.id] || 0 }));
}

/* ---------- head-to-head ---------- */
export async function recordH2H(won) { if (sb && me.profile) await sb.rpc('record_h2h', { did_win: won }); }
export async function myH2H() {
  if (!me.profile) return null;
  const { data } = await sb.from('h2h_stats').select('wins, played').eq('user_id', me.user.id).maybeSingle();
  return data || { wins: 0, played: 0 };
}

/* ---------- profiles ---------- */
export async function playerProfile(id) {
  const [{ data: profile }, { data: scores }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', id).maybeSingle(),
    sb.from('scores').select('board, value, total, seconds').eq('user_id', id).order('board'),
  ]);
  return { profile, scores: scores || [] };
}
export async function updateUsername(n) {
  if (!validName(n)) throw new Error('Usernames are 3–20 letters, numbers or _.');
  const { data, error } = await sb.from('profiles').update({ username: n }).eq('id', me.user.id).select('*').single();
  if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : error.message);
  me.profile = data; emit();
}
export async function setHome(id) {
  const { data, error } = await sb.from('profiles').update({ home: id || '' }).eq('id', me.user.id).select('*').single();
  if (error) throw error; me.profile = data; emit();
}
export async function changePassword(p) {
  if (!p || p.length < 6) throw new Error('Use at least 6 characters.');
  const { error } = await sb.auth.updateUser({ password: p }); if (error) throw error;
}
export async function deleteAccount() {
  const { error } = await sb.rpc('delete_me'); if (error) throw error;
  store.set('uploaded:' + me.user.id, false);
  await sb.auth.signOut();
}

/* ---------- sync between devices ---------- */
// What follows a player around: game history, bests, achievements, countries found, daily log, XP, last results.
const SYNC = ['history', 'best', 'ach', 'ever', 'dailyLog', 'xp', 'results', 'home', 'cstats'];
function merge(local, remote) {
  const out = { ...remote, ...local };
  const h = new Map(); for (const r of [...(remote.history || []), ...(local.history || [])]) h.set(r.d + '|' + r.k, r);
  out.history = [...h.values()].sort((a, b) => a.d - b.d).slice(-400);
  out.best = { ...(remote.best || {}) };
  for (const [k, b] of Object.entries(local.best || {})) { const o = out.best[k]; if (!o || b.v > o.v || (b.v === o.v && b.t < o.t)) out.best[k] = b; }
  out.ach = { ...(local.ach || {}), ...(remote.ach || {}) };
  out.ever = [...new Set([...(remote.ever || []), ...(local.ever || [])])];
  out.dailyLog = { ...(local.dailyLog || {}), ...(remote.dailyLog || {}) };
  out.xp = Math.max(remote.xp || 0, local.xp || 0);
  out.cstats = { ...(remote.cstats || {}) };
  for (const [id, [r, w]] of Object.entries(local.cstats || {})) { const o = out.cstats[id] || [0, 0]; out.cstats[id] = [Math.max(o[0], r), Math.max(o[1], w)]; }
  out.results = { ...(remote.results || {}), ...(local.results || {}) };
  out.home = local.home || remote.home || '';
  return out;
}
const localData = () => Object.fromEntries(SYNC.map(k => [k, store.get(k, undefined)]).filter(([, v]) => v !== undefined));
async function syncDown() {
  if (!me.profile) return;
  const { data } = await sb.from('user_data').select('data').eq('user_id', me.user.id).maybeSingle();
  const merged = merge(localData(), data?.data || {});
  for (const b in merged.best || {}) merged.best[b] = fixBest(merged.best[b]);
  for (const k of SYNC) if (merged[k] !== undefined) store.set(k, merged[k]);
  await pushNow();
}
async function pushNow() {
  if (!me.profile) return;
  const d = localData(), h = d.history || [];
  await sb.from('user_data').upsert({ user_id: me.user.id, data: d, updated_at: new Date().toISOString() });
  const pub = { xp: d.xp || 0, games: h.length, playtime: h.reduce((s, r) => s + (r.t || 0), 0), found: (d.ever || []).length, achievements: Object.keys(d.ach || {}) };
  const { data } = await sb.from('profiles').update(pub).eq('id', me.user.id).select('*').single();
  if (data) me.profile = data;
}
let pushTimer = 0;
export function syncUp() { if (!sb || !me.profile) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => pushNow().catch(e => console.warn('sync', e)), 1500); }

export async function allScores() {
  const { data, error } = await sb.from('scores').select('user_id, board, value, total, seconds, profiles(username)').limit(5000);
  if (error) throw error;
  return data.map(r => ({ id: r.user_id, board: r.board, v: r.value, n: r.total, t: r.seconds, name: r.profiles?.username || 'Someone' }));
}

/* ---------- premium and once-a-day plays ---------- */
export const isPremium = () => !!(me.profile?.premium_until && new Date(me.profile.premium_until) > new Date());
export async function recordPlay(mode, day) {
  if (!sb || !me.profile) return;
  await sb.from('daily_plays').upsert({ user_id: me.user.id, day, mode }, { onConflict: 'user_id,day,mode', ignoreDuplicates: true });
}
export async function playsToday(day) {
  if (!sb || !me.profile) return [];
  const { data } = await sb.from('daily_plays').select('mode').eq('user_id', me.user.id).eq('day', day);
  return (data || []).map(r => r.mode);
}

// games already played today on another device count here too
async function pullPlays() {
  const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const modes = await playsToday(day), k = 'plays:' + day, p = store.get(k, {});
  for (const m of modes) p[m] = p[m] || Date.now();
  store.set(k, p);
}
