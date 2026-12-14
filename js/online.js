// Accounts and shared data on the public site, through Supabase.
// On claude.ai the page cannot reach Supabase, so everything here stays switched off there.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { store } from './state.js';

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
    const { data } = await sb.from('profiles').select('id, username').eq('id', user.id).maybeSingle();
    me.profile = data;
    if (!data && user.user_metadata?.username) { try { await createProfile(user.user_metadata.username); } catch (e) { /* asked again in the account panel */ } }
    if (me.profile) uploadLocalBests();
  }
  emit();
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
  const { data, error } = await sb.from('profiles').insert({ id: me.user.id, username }).select('id, username').single();
  if (error) throw new Error(error.code === '23505' ? 'That username is taken.' : error.message);
  me.profile = data; emit(); uploadLocalBests();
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
  const { data } = await sb.from('daily_results').select('user_id, guesses, won').eq('day', day).in('user_id', ids);
  const by = Object.fromEntries((data || []).map(r => [r.user_id, r]));
  return [{ id: me.user.id, name: me.profile.username, me: true }, ...list].map(p => ({ ...p, res: by[p.id] || null }));
}

/* ---------- head-to-head ---------- */
export async function recordH2H(won) { if (sb && me.profile) await sb.rpc('record_h2h', { did_win: won }); }
export async function myH2H() {
  if (!me.profile) return null;
  const { data } = await sb.from('h2h_stats').select('wins, played').eq('user_id', me.user.id).maybeSingle();
  return data || { wins: 0, played: 0 };
}
