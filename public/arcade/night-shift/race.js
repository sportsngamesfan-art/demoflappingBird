const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#status');
const speed = document.querySelector('#speed');
const bestLabel = document.querySelector('#best');
const finish = 2000;
const playerY = 292;
const lanes = [104, 180, 256];
let best = 0;
try { best = Number(localStorage.getItem('night-shift.best')) || 0; } catch {}
let lane = 1, x = lanes[lane], meters = 0, time = 0, boost = 0;
let spawn = 0, cooldown = 0, damage = 0, rivals = [], mode = 'ready';
let previous;

function control(key) {
  if (key === ' ' && mode === 'paused') {
    mode = 'running';
    previous = undefined;
    return;
  }
  if (key === ' ') {
    if (mode !== 'running') {
      lane = 1;
      x = lanes[lane];
      meters = time = boost = cooldown = damage = 0;
      rivals = [];
      spawn = .65;
      mode = 'running';
      status.textContent = 'Green light. Watch for traffic.';
    } else if (cooldown <= 0) {
      boost = 1.1;
      cooldown = 3.5;
    }
  }
  if (mode !== 'running') return;
  if (key === 'ArrowLeft') lane = Math.max(0, lane - 1);
  if (key === 'ArrowRight') lane = Math.min(2, lane + 1);
}
document.addEventListener('keydown', event => {
  if ((event.isTrusted && event.target.closest?.('button,a')) || !['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) return;
  event.preventDefault();
  if (!event.repeat) control(event.key);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'running') {
    mode = 'paused';
    status.textContent = 'Paused · Press Start to resume.';
  }
});
document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('click', () => control(button.dataset.key));
});

function update(dt) {
  time += dt;
  boost -= dt;
  cooldown -= dt;
  damage -= dt;
  const pace = damage > 0 ? 28 : boost > 0 ? 110 : 68;
  meters = Math.min(finish, meters + pace * dt);
  x += (lanes[lane] - x) * Math.min(1, 15 * dt);
  spawn -= dt;
  if (spawn <= 0) {
    rivals.push({ x: lanes[Math.floor(Math.random() * lanes.length)], y: -40 });
    spawn = Math.max(.5, .95 - meters / 5000);
  }
  for (const rival of rivals) {
    rival.y += (85 + pace * 1.35) * dt;
    if (!rival.hit && Math.abs(rival.y - playerY) < 37 && Math.abs(rival.x - x) < 26) {
      rival.hit = true;
      damage = 1.5;
      boost = 0;
    }
  }
  rivals = rivals.filter(rival => rival.y < 400);
  const remaining = Math.max(0, 36 - time);
  speed.textContent = `${(meters / 1000).toFixed(2)} km · ${Math.ceil(remaining)}s`;
  bestLabel.textContent = best ? `Best ${best.toFixed(1)}s` : '';
  if (meters >= finish) {
    mode = 'finished';
    if (!best || time < best) {
      best = time;
      try { localStorage.setItem('night-shift.best', String(best)); } catch {}
      bestLabel.textContent = `Best ${best.toFixed(1)}s`;
    }
    status.textContent = `Finished in ${time.toFixed(1)}s. Press Start to race again.`;
  } else if (!remaining) {
    mode = 'finished';
    status.textContent = 'Time’s up. Press Start to try again.';
  } else {
    status.textContent = damage > 0 ? 'Collision · speed reduced' : cooldown > 0 ? 'Boost recharging' : 'Boost ready';
  }
}
function car(cx, cy, color) {
  ctx.fillStyle = '#040907';
  ctx.fillRect(cx - 17, cy - 17, 34, 35);
  ctx.fillStyle = color;
  ctx.fillRect(cx - 13, cy - 24, 26, 46);
  ctx.fillStyle = '#10263b';
  ctx.fillRect(cx - 10, cy - 14, 20, 13);
  ctx.fillStyle = '#ff7f69';
  ctx.fillRect(cx - 10, cy + 17, 6, 3);
  ctx.fillRect(cx + 4, cy + 17, 6, 3);
}
function draw() {
  ctx.fillStyle = '#0c231b';
  ctx.fillRect(0, 0, 360, 360);
  ctx.fillStyle = '#172228';
  ctx.fillRect(65, 0, 230, 360);
  const offset = (meters * 2.1) % 48;
  for (let y = offset - 48; y < 360; y += 48) {
    ctx.fillStyle = '#78b993';
    ctx.fillRect(62, y, 3, 23);
    ctx.fillRect(295, y, 3, 23);
    ctx.fillStyle = '#576a6d';
    ctx.fillRect(141, y, 2, 20);
    ctx.fillRect(217, y, 2, 20);
  }
  for (const rival of rivals) car(rival.x, rival.y, '#f59a60');
  car(x, playerY, boost > 0 ? '#a8e8ff' : '#75f5a4');
}
function frame(now) {
  if (mode === 'running' && previous !== undefined) update(Math.min(.05, (now - previous) / 1000));
  draw();
  previous = now;
  requestAnimationFrame(frame);
}
draw();
if (best) bestLabel.textContent = `Best ${best.toFixed(1)}s`;
requestAnimationFrame(frame);
