// Small synthesized sound effects (no audio files). Off unless the player turns them on.
import { store } from './state.js';

let ctx = null;
export const soundOn = () => store.get('sound', false);
export function setSound(on) { store.set('sound', on); if (on) blip('good'); }

function tone(freq, start, dur, type = 'sine', vol = .12) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + .01);
  g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + .05);
}
export function blip(kind) {
  if (!soundOn()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (kind === 'good') { tone(660, 0, .12); tone(990, .07, .16); }
    else if (kind === 'bad') { tone(180, 0, .22, 'triangle', .1); }
    else if (kind === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .11, .3, 'triangle', .1)); }
    else if (kind === 'tick') tone(1200, 0, .05, 'square', .03);
  } catch (e) { /* audio not allowed here */ }
}
