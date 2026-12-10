import { installDiscovery } from './arcade-discovery.js';
import { createRadarCabinet } from './radar-cabinet.js';
import { createCommunityArcade } from './community-arcade.js';

// Local profile and synthesized, opt-in arcade audio. No network required.
const key = 'social-games.profile.v2';
let profile;
try { profile = JSON.parse(localStorage.getItem(key)); } catch {}
if (!profile?.id) profile = { id: crypto.randomUUID(), sound: true, favorites: [], visits: {} };
const save = () => { try { localStorage.setItem(key, JSON.stringify(profile)); } catch {} };
save();
let audio;
function tone(kind) {
  if (!profile.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const notes = { select: [440, 660], back: [392, 294], play: [440, 554, 659], toggle: [523], favorite: [659, 880] }[kind] || [440];
    notes.forEach((freq, i) => {
      const t = audio.currentTime + i * .055, osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = 'sine'; osc.frequency.value = freq; gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(.045, t + .012); gain.gain.exponentialRampToValueAtTime(.0001, t + .11);
      osc.connect(gain); gain.connect(audio.destination); osc.start(t); osc.stop(t + .12);
    });
  } catch { /* audio unavailable */ }
}
export function initArcadeV2() {
  const policeChaseUrl = 'https://police-chase-dx.vercel.app/';
  const editions = [['snake','Snake','Arcade','▦'],['breakout','Brick breaker','Arcade','▤'],['memory','Memory','Puzzle','◈'],['lights-out','Lights Out','Logic','✳'],['mini-sudoku','Mini Sudoku','Logic','▥'],['slide-15','Slide 15','Puzzle','▧'],['minesweeper','Minesweeper','Logic','✦'],['sokoban','Warehouse','Puzzle','▣'] ,['night-shift','Night Shift Rally','Racing','⟐'], ['police-chase-dx','Police Chase DX','Racing','◆',policeChaseUrl], ['reaction-duel','Reaction Duel','Local multiplayer','⚡'], ['parking-master','Parking Master','Racing','▥']];
  let refreshDiscovery = () => {};
  function recordPlay(slug) {
    profile.visits[slug] = (profile.visits[slug] || 0) + 1;
    profile.recentPlays ||= {};
    profile.recentPlays[slug] = Date.now();
    save();
    refreshDiscovery();
  }
  const { cabinet, selectCommunity, selectGame } = createRadarCabinet(editions, tone, recordPlay);
  document.querySelector('.ott-hero').before(cabinet);
  const section = document.createElement('section'); section.className = 'new-arcade';
  const heading = document.createElement('h2'); heading.textContent = 'The classics collection'; section.append(heading);
  const grid = document.createElement('div'); grid.className = 'new-arcade-grid'; section.append(grid);
  for (const [slug,name,type,symbol,externalUrl] of editions) {
    const a = document.createElement('a'); a.className = 'new-arcade-tile'; a.href = externalUrl || `/arcade/${slug}/index.html`; a.dataset.kind = type;
    const art = document.createElement('span'); art.className = 'tile-symbol'; art.textContent = symbol;
    const label = document.createElement('strong'); label.textContent = name;
    const genre = document.createElement('small'); genre.textContent = externalUrl ? type : `${type} / LOCAL`;
    a.append(art,label,genre); a.addEventListener('click',event=>{ if (externalUrl && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); selectGame(name); } else recordPlay(slug); tone('play'); }); grid.append(a);
  }
  document.querySelector('.ott-rows').append(section);
  const community = createCommunityArcade((slug, game) => {
    selectCommunity(game);
    profile.visits[slug] = (profile.visits[slug] || 0) + 1;
    save();
    tone('play');
  });
  section.after(community);
  refreshDiscovery = installDiscovery({ profile, save, games: editions, cabinet, catalog: community, selectGame });
  const browse = document.createElement('a');
  browse.className = 'library-jump';
  browse.href = '#community-arcade';
  browse.textContent = 'Browse community games';
  document.querySelector('.ott-hero__content').append(browse);
  const bar = document.querySelector('.ott-topbar__center');
  bar.replaceChildren();
  const id = document.createElement('span'); id.className = 'arcade-id'; id.textContent = `PLAYER ${profile.id.slice(0, 8).toUpperCase()}`;
  const sound = document.createElement('button'); sound.className = 'arcade-sound';
  const refreshSound = () => { sound.textContent = profile.sound ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-pressed', String(profile.sound)); };
  refreshSound(); sound.onclick = () => { profile.sound = !profile.sound; save(); refreshSound(); tone('toggle'); };
  bar.append(id, sound);
  document.querySelectorAll('.ott-card__players').forEach(el => el.remove());
  document.querySelectorAll('.ott-card').forEach(card => {
    const game = card.dataset.game;
    const favorite = document.createElement('button'); favorite.className = 'arcade-favorite'; favorite.type = 'button';
    const refresh = () => { const active = profile.favorites.includes(game); favorite.textContent = active ? '★' : '☆'; favorite.setAttribute('aria-pressed', String(active)); favorite.setAttribute('aria-label', `Favorite ${game}`); };
    refresh(); favorite.onclick = e => { e.stopPropagation(); profile.favorites = profile.favorites.includes(game) ? profile.favorites.filter(x => x !== game) : [...profile.favorites, game]; save(); document.querySelectorAll(`.ott-card[data-game="${game}"] .arcade-favorite`).forEach(b => { b.textContent = profile.favorites.includes(game) ? '★' : '☆'; b.setAttribute('aria-pressed', String(profile.favorites.includes(game))); }); tone('favorite'); };
    card.append(favorite);
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('button'); if (!button || button.disabled || button.matches('.arcade-sound,.arcade-favorite')) return;
    const card = button.closest('.ott-card');
    if (card && button.matches('.ott-card__play')) { const game = card.dataset.game; profile.visits[game] = (profile.visits[game] || 0) + 1; save(); }
    tone(/home|back|cancel/i.test(button.id + button.textContent) ? 'back' : /play|start|join/i.test(button.id + button.textContent) ? 'play' : 'select');
  });
}
