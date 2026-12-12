const creditKey = 'social-games.cabinet.credits';
const initialGame = { name: 'Snake', url: '/arcade/snake/index.html', local: true };

export function createRadarCabinet(editions, playSound, recordPlay) {
  let selected = initialGame;
  let active = null;
  let credits = 3;
  try {
    const saved = localStorage.getItem(creditKey);
    if (saved !== null && /^\d+$/.test(saved)) credits = Math.min(99, Number(saved));
  } catch {}
  const cabinet = document.createElement('section');
  cabinet.className = 'radar-cabinet';
  cabinet.setAttribute('aria-label', 'Radar arcade cabinet');
  cabinet.innerHTML = `
    <div class="radar-marquee"><h1>Radar Arcade</h1><output aria-live="polite"></output></div>
    <div class="radar-monitor">
      <div class="radar-standby"><div class="radar-scope" aria-hidden="true"></div>
        <div><label for="radar-game-select">Cabinet game</label>
        <select id="radar-game-select"></select>
        <p class="radar-status" role="status"></p></div>
      </div>
      <div class="radar-game" hidden></div>
    </div>
    <div class="radar-deck">
      <div class="radar-stick" role="group" aria-label="Joystick">
        <button type="button" data-direction="ArrowUp" aria-label="Up">▲</button>
        <button type="button" data-direction="ArrowLeft" aria-label="Left">◀</button>
        <span aria-hidden="true"></span>
        <button type="button" data-direction="ArrowRight" aria-label="Right">▶</button>
        <button type="button" data-direction="ArrowDown" aria-label="Down">▼</button>
      </div>
      <div class="radar-buttons" role="group" aria-label="Cabinet buttons">
        <button type="button" data-action="coin">Coin</button>
        <button type="button" data-action="start">Start</button>
        <button type="button" data-action="action">Action</button>
        <button type="button" data-action="exit">Exit</button>
      </div>
    </div>`;
  const output = cabinet.querySelector('output');
  const status = cabinet.querySelector('.radar-status');
  const standby = cabinet.querySelector('.radar-standby');
  const screen = cabinet.querySelector('.radar-game');
  const select = cabinet.querySelector('select');
  const games = editions.map(([slug, name, , , externalUrl]) => ({ slug, name, url: externalUrl || `/arcade/${slug}/index.html`, local: !externalUrl, standalone: Boolean(externalUrl) }));
  const communityOption = new Option('', 'community');
  communityOption.hidden = true;
  games.forEach((game, index) => select.add(new Option(game.name, String(index))));
  select.add(communityOption);
  let communityGame;
  select.onchange = () => choose(select.value === 'community' ? communityGame : games[Number(select.value)]);
  function updateCredits() {
    output.textContent = `Credits ${String(credits).padStart(2, '0')}`;
    try { localStorage.setItem(creditKey, String(credits)); } catch {}
  }
  function close() {
    screen.replaceChildren();
    screen.hidden = true;
    standby.hidden = false;
    active = null;
    cabinet.classList.remove('is-playing');
    cabinet.classList.remove('native-controls');
    document.getElementById('screen-home').classList.remove('arcade-immersive');
  }
  function choose(game) {
    close();
    selected = game;
    const index = games.indexOf(game);
    if (index < 0) {
      communityOption.textContent = game.name;
      communityOption.hidden = false;
    }
    select.value = index < 0 ? 'community' : String(index);
    status.textContent = `${game.name} selected · Press Start`;
  }
  function sendKey(key) {
    const frame = screen.querySelector('iframe');
    const doc = frame?.contentDocument;
    if (doc) doc.dispatchEvent(new KeyboardEvent('keydown', { key, code: key === ' ' ? 'Space' : key, bubbles: true, cancelable: true }));
  }
  function start() {
    if (active) return;
    if (!credits) {
      status.textContent = 'Insert a free coin to play.';
      cabinet.querySelector('[data-action=coin]').focus();
      return;
    }
    credits--;
    updateCredits();
    if (selected.slug) recordPlay(selected.slug);
    if (selected.standalone) {
      window.open(selected.url, '_blank', 'noopener');
      status.replaceChildren('Launched in a new tab. ');
      const link = document.createElement('a');
      link.href = selected.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open Police Chase DX';
      status.append(link);
      playSound('play');
      return;
    }
    active = selected;
    const frame = document.createElement('iframe');
    frame.title = selected.name;
    if (!selected.local) frame.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
    frame.src = selected.url;
    const fallback = document.createElement('a');
    fallback.href = selected.fallbackUrl || selected.url;
    fallback.target = '_blank';
    fallback.rel = 'noopener';
    fallback.textContent = 'Open game in its own tab';
    const toolbar = document.createElement('div');
    toolbar.className = 'arcade-player-tools';
    const title = document.createElement('strong');
    title.textContent = selected.name;
    toolbar.append(title);
    for (const [label, run] of [
      ['Restart', () => { frame.src = active.url; }],
      ['Fullscreen', () => { if (document.fullscreenElement) document.exitFullscreen()?.catch(() => {}); else cabinet.requestFullscreen?.()?.catch(() => {}); }],
      ['Exit', close]
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = run;
      if (label !== 'Fullscreen' || document.fullscreenEnabled) toolbar.append(button);
    }
    screen.append(toolbar, frame, fallback);
    cabinet.classList.add('is-playing');
    if (['reaction-duel', 'parking-master'].includes(selected.slug)) cabinet.classList.add('native-controls');
    document.getElementById('screen-home').classList.add('arcade-immersive');
    standby.hidden = true;
    screen.hidden = false;
    playSound('play');
  }
  cabinet.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { action, direction } = button.dataset;
    if (direction) {
      if (active?.local) sendKey(direction);
      if (!active) {
        const step = /Up|Left/.test(direction) ? -1 : 1;
        const index = games.indexOf(selected);
        choose(games[(Math.max(0, index) + step + games.length) % games.length]);
      }
      return;
    }
    if (action === 'coin') {
      credits = Math.min(99, credits + 1);
      updateCredits();
      status.textContent = 'Coin accepted.';
      playSound('select');
    }
    if (action === 'start') start();
    if (action === 'action' && active?.local) sendKey(' ');
    if (action === 'action' && !active) start();
    if (action === 'exit') {
      close();
      status.textContent = `${selected.name} selected · Press Start`;
    }
  });
  choose(games[0]);
  updateCredits();
  return {
    cabinet,
    selectGame(name) {
      cabinet.hidden = false;
      choose(games.find(game => game.name === name));
      cabinet.scrollIntoView({ block: 'start' });
      cabinet.querySelector('[data-action=start]').focus({ preventScroll: true });
    },
    selectCommunity(game) {
      cabinet.hidden = false;
      communityGame = game;
      choose(game);
      cabinet.scrollIntoView({ block: 'start' });
      cabinet.querySelector('[data-action=start]').focus({ preventScroll: true });
    }
  };
}
