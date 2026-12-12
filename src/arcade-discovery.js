export function installDiscovery({ profile, save, games, cabinet, catalog, selectGame }) {
  const home = document.getElementById('screen-home');
  const scroll = home.querySelector('.ott-scroll-body');
  const dashboard = document.createElement('section');
  dashboard.className = 'arcade-dashboard';
  dashboard.innerHTML = `
    <header><h1>Pick your game.</h1><button type="button" data-browse>Browse all games →</button></header>
    <section data-row="continue"><h2>Continue playing</h2><div></div></section>
    <section data-row="featured"><h2>Featured</h2><div></div></section>
    <section data-row="popular"><h2>Popular on this device</h2><div></div></section>
    <section data-row="recent"><h2>Recently played</h2><div></div></section>
    <section data-row="favorites"><h2>Favourites</h2><div></div></section>`;
  scroll.prepend(dashboard);
  dashboard.querySelector('[data-browse]').onclick = () => show('Games');
  const info = document.createElement('section');
  info.className = 'arcade-info';
  info.hidden = true;
  scroll.append(info);
  const nav = document.createElement('nav');
  nav.className = 'arcade-bottom';
  nav.setAttribute('aria-label', 'Arcade navigation');
  const buttons = new Map();
  for (const name of ['Home', 'Games', 'Friends', 'Leaderboard', 'Profile']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = () => show(name);
    buttons.set(name, button);
    nav.append(button);
  }
  home.append(nav);
  const rows = home.querySelector('.ott-rows');
  const hero = home.querySelector('.ott-hero');
  const list = new Map(games.map(([id, name, genre, symbol]) => [id, { name, genre, symbol }]));
  function fill(key, ids) {
    const section = dashboard.querySelector(`[data-row=${key}]`);
    const grid = section.querySelector('div');
    grid.replaceChildren();
    for (const id of ids) {
      const game = list.get(id);
      const card = document.createElement('article');
      const title = document.createElement('button');
      card.dataset.game = id;
      const art = document.createElement('span');
      art.className = 'dashboard-game-art';
      art.setAttribute('aria-hidden', 'true');
      art.textContent = game.symbol;
      const name = document.createElement('span');
      name.textContent = game.name;
      title.append(art, name);
      title.onclick = () => selectGame(game.name);
      const favorite = document.createElement('button');
      const saved = profile.favorites.includes(id);
      favorite.textContent = saved ? '★' : '☆';
      favorite.setAttribute('aria-label', `Favourite ${game.name}`);
      favorite.setAttribute('aria-pressed', String(saved));
      favorite.onclick = () => {
        profile.favorites = saved ? profile.favorites.filter(item => item !== id) : [...profile.favorites, id];
        save();
        refresh();
        dashboard.querySelectorAll('[aria-label]').forEach(button => {
          if (button.getAttribute('aria-label') === favorite.getAttribute('aria-label') && document.activeElement === document.body) button.focus();
        });
      };
      const genre = document.createElement('small');
      genre.textContent = game.genre === 'Local multiplayer' ? '2 players · Same device' : game.genre + ' · Solo';
      card.append(title, favorite, genre);
      grid.append(card);
    }
    section.hidden = !ids.length;
  }
  function refresh() {
    const recent = Object.keys(profile.recentPlays || {}).filter(id => list.has(id))
      .sort((a, b) => profile.recentPlays[b] - profile.recentPlays[a]);
    const popular = [...list.keys()].filter(id => profile.visits[id])
      .sort((a, b) => profile.visits[b] - profile.visits[a]);
    fill('continue', recent.slice(0, 1));
    fill('featured', ['police-chase-dx', 'night-shift', 'reaction-duel', 'parking-master']);
    fill('popular', popular.slice(0, 4));
    fill('recent', recent.slice(1, 5));
    fill('favorites', profile.favorites.filter(id => list.has(id)));
  }
  function show(name) {
    const browsing = name === 'Home' || name === 'Games';
    buttons.forEach((button, label) => {
      if (name === label) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    dashboard.hidden = name !== 'Home';
    cabinet.hidden = true;
    hero.hidden = true;
    rows.hidden = !browsing;
    info.hidden = browsing;
    if (!browsing) {
      const heading = document.createElement('h2');
      heading.textContent = name;
      const subtitle = document.createElement('p');
      subtitle.textContent = {
        Friends: 'Play with friends using room codes.',
        Leaderboard: 'Your racing record on this device.',
        Profile: `Player ${profile.id.slice(0, 8).toUpperCase()} · ${profile.favorites.length} favourites`
      }[name];
      info.replaceChildren(heading, subtitle);
      if (name === 'Friends') {
        for (const [id, label] of [['qa-create', 'Create room'], ['qa-join', 'Join room'], ['qa-quickmatch', 'Quick match']]) {
          const action = document.createElement('button');
          action.className = 'btn btn-secondary';
          action.textContent = label;
          action.onclick = () => document.getElementById(id).click();
          info.append(action);
        }
      }
      if (name === 'Leaderboard') {
        const record = document.createElement('p');
        let time = 0;
        try { time = Number(localStorage.getItem('night-shift.best')); } catch {}
        record.textContent = time > 0 ? `Night Shift Rally · ${time.toFixed(1)}s` : 'Finish Night Shift Rally to set a time.';
        info.append(record);
      }
    }
    home.dataset.arcadeView = name.toLowerCase();
    scroll.scrollTop = 0;
    if (name === 'Games') catalog.querySelector('input').focus({ preventScroll: true });
  }
  refresh();
  show('Home');
  return refresh;
}
