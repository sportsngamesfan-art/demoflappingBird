import { createBeeper } from '../party-audio.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const output = document.querySelector('#status');
const difficulty = document.querySelector('#difficulty');
const pauseButton = document.querySelector('#pause');
const beep = createBeeper(document.querySelector('#mute'), 'parking-master.mute');
const held = new Set();
const wheels = new Map();
const obstacles = [{x:70,y:38,w:70,h:34},{x:219,y:38,w:70,h:34},{x:250,y:123,w:67,h:34}];
let car, bay, score, elapsed, done, paused, best, previous;
function reset() {
  car = { x:180, y:220, angle:-Math.PI/2, velocity:0 };
  bay = { x:difficulty.value === 'hard' ? 158 : 147, y:20, w:difficulty.value === 'hard' ? 44 : 66,h:62 };
  elapsed = score = 0;
  done = paused = false;
  held.clear();
  wheels.clear();
  pauseButton.textContent = 'Pause';
  pauseButton.disabled = false;
  best = 0;
  try { best = Number(localStorage.getItem('parking-master.best.' + difficulty.value)) || 0; } catch {}
  output.textContent = 'Park in the yellow bay.';
}
function togglePause() {
  if (done) return;
  paused = !paused;
  held.clear();
  wheels.clear();
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  output.textContent = paused ? 'Paused' : 'Park in the yellow bay.';
}
function update(dt) {
  const pressing = key => held.has(key) || [...wheels.values()].includes(key);
  const throttle = Number(pressing('ArrowUp')) - Number(pressing('ArrowDown'));
  const turn = Number(pressing('ArrowRight')) - Number(pressing('ArrowLeft'));
  elapsed += dt;
  car.velocity += (throttle * 82 - car.velocity) * Math.min(1, dt * 6);
  car.angle += turn * 2.1 * dt * Math.sign(car.velocity) * Math.min(1, Math.abs(car.velocity) / 25);
  const x = car.x + Math.cos(car.angle) * car.velocity * dt;
  const y = car.y + Math.sin(car.angle) * car.velocity * dt;
  const collision = x < 15 || x > 345 || y < 15 || y > 245 || obstacles.some(o =>
    x + 13 > o.x && x - 13 < o.x + o.w && y + 13 > o.y && y - 13 < o.y + o.h);
  if (!collision) { car.x = x; car.y = y; }
  else {
    if (Math.abs(car.velocity) > 12) beep(170);
    car.velocity = 0;
  }
  if (Math.abs(car.velocity) < 5 && Math.abs(Math.sin(car.angle)) > .94 &&
      car.x > bay.x + 12 && car.x < bay.x + bay.w - 12 &&
      car.y > bay.y + 15 && car.y < bay.y + bay.h - 15) {
    done = true;
    pauseButton.disabled = true;
    score = Math.max(10, 1000 - Math.floor(elapsed * 16));
    if (score > best) {
      best = score;
      try { localStorage.setItem('parking-master.best.' + difficulty.value, String(best)); } catch {}
    }
    beep(790);
    output.textContent = `Parked! Score ${score} · Best ${best}`;
  }
}
function draw() {
  ctx.fillStyle = '#25333b';
  ctx.fillRect(0,0,360,260);
  ctx.strokeStyle = '#ffcc70';
  ctx.lineWidth = 2;
  ctx.strokeRect(bay.x,bay.y,bay.w,bay.h);
  ctx.fillStyle = '#ffcc70';
  ctx.fillText('P',bay.x + bay.w/2 - 3,bay.y + 13);
  for (const o of obstacles) {
    ctx.fillStyle = '#b2756c';
    ctx.fillRect(o.x,o.y,o.w,o.h);
    ctx.fillStyle = '#253746';
    ctx.fillRect(o.x + 12,o.y + 5,o.w - 24, o.h - 10);
  }
  ctx.save();
  ctx.translate(car.x,car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = '#7ac6fd';
  ctx.fillRect(-14,-8,28,16);
  ctx.fillStyle = '#182b3e';
  ctx.fillRect(1,-6,7,12);
  ctx.restore();
  ctx.fillStyle = '#e5edf4';
  ctx.fillText(`${elapsed.toFixed(1)} s · Best ${best || '—'}`,10,250);
}
document.querySelectorAll('[data-key]').forEach(button => {
  button.onpointerdown = event => {
    button.setPointerCapture(event.pointerId);
    wheels.set(event.pointerId, button.dataset.key);
  };
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(name, event => wheels.delete(event.pointerId));
  }
});
document.addEventListener('keydown', event => {
  if (event.target.closest('select')) return;
  if (event.key.startsWith('Arrow')) { event.preventDefault(); held.add(event.key); }
  if (event.key === 'Escape' && !event.repeat) togglePause();
});
document.addEventListener('keyup', event => held.delete(event.key));
window.addEventListener('blur', () => { if (!paused && !done) togglePause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && !done) togglePause(); });
pauseButton.onclick = togglePause;
document.querySelector('#restart').onclick = reset;
difficulty.onchange = reset;
function frame(now) {
  if (!paused && !done && previous !== undefined) update(Math.min(.05,(now-previous)/1000));
  draw();
  previous = now;
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
