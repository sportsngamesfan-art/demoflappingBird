import { createBeeper } from '../party-audio.js';

const byId = id => document.getElementById(id);
const signal = byId('signal');
const score = byId('score');
const next = byId('next');
const beep = createBeeper(byId('mute'), 'reaction-duel.mute');
let points = [0, 0], phase = 'ready', timer, startTime, fastest = Infinity;
try { fastest = Number(localStorage.getItem('reaction-duel.fastest')) || Infinity; } catch {}
function render(message) {
  signal.textContent = message;
  signal.dataset.phase = phase;
  score.textContent = `${points[0]} – ${points[1]}${Number.isFinite(fastest) ? ` · Best ${fastest} ms` : ''}`;
  next.disabled = ['wait', 'go', 'finished'].includes(phase);
  next.textContent = phase === 'paused' ? 'Resume round' : 'Start round';
  byId('pause').disabled = !['wait', 'go'].includes(phase);
}
function start() {
  if (!['ready', 'paused'].includes(phase)) return;
  phase = 'wait';
  beep(290);
  render('Wait for GO…');
  timer = setTimeout(() => {
    startTime = performance.now();
    phase = 'go';
    render('GO!');
    beep(740);
  }, 1000 + Math.random() * 2300);
}
function tap(player) {
  if (!['go', 'wait'].includes(phase)) return;
  clearTimeout(timer);
  const early = phase === 'wait';
  const winner = early ? 1 - player : player;
  const elapsed = Math.max(1, Math.round(performance.now() - startTime));
  if (!early && elapsed < fastest) {
    fastest = elapsed;
    try { localStorage.setItem('reaction-duel.fastest', String(fastest)); } catch {}
  }
  points[winner]++;
  phase = points[winner] === 5 ? 'finished' : 'ready';
  beep(early ? 190 : 880);
  const result = early ? `Player ${player + 1} false-started.` : `Player ${winner + 1} won in ${elapsed} ms.`;
  render(phase === 'finished' ? `Player ${winner + 1} wins the match! ${result}` : result);
}
function pause() {
  if (!['wait', 'go'].includes(phase)) return;
  clearTimeout(timer);
  phase = 'paused';
  render('Paused. Resume to restart the round.');
}
next.onclick = start;
byId('one').onclick = () => tap(0);
byId('two').onclick = () => tap(1);
byId('pause').onclick = pause;
byId('restart').onclick = () => {
  clearTimeout(timer);
  phase = 'ready';
  points = [0, 0];
  render('Ready for a new match.');
};
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', event => {
  if (event.repeat) return;
  if (event.key.toLowerCase() === 'a') tap(0);
  if (event.key.toLowerCase() === 'l') tap(1);
  if (event.key === 'Escape') pause();
});
render('Ready when both players are.');
