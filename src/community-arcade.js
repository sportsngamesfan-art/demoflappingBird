import catalog from './community-games.json';

export function createCommunityArcade(onPlay) {
  const section = document.createElement('section');
  section.className = 'community-arcade';
  section.id = 'community-arcade';
  section.innerHTML = `
    <header class="library-heading"><h2>Community arcade</h2>
      <div class="library-sources"><a href="https://github.com/sausi-7/games">Games Hub</a><a href="https://github.com/js13kGames/games">JS13K</a><a href="https://github.com/duysqubix/web-arcade">Web Arcade</a></div></header>
    <div class="library-controls">
      <label>Search games <input type="search" placeholder="Title or keyword"></label>
      <label>Category <select><option value="">All categories</option></select></label>
      <label>Sort <select aria-label="Sort games"><option value="default">Featured order</option><option value="az">Title A–Z</option><option value="za">Title Z–A</option></select></label>
    </div>
    <p role="status"></p><div class="library-grid"></div>
    <button type="button" class="btn btn-secondary">Load more games</button>`;
  const search = section.querySelector('input');
  const category = section.querySelector('select');
  const sort = section.querySelector('[aria-label="Sort games"]');
  const grid = section.querySelector('.library-grid');
  const status = section.querySelector('[role=status]');
  const more = section.querySelector('button');
  const categories = new Map(catalog.categories.map(item => [item.id, item]));
  for (const item of categories.values()) category.add(new Option(item.label, item.id));
  const pageSize = 24;
  let visible = pageSize;
  function render() {
    const query = search.value.trim().toLowerCase();
    const matches = catalog.games.filter(game =>
      (!category.value || game.category === category.value) &&
      [game.name, game.description, ...game.tags].join(' ').toLowerCase().includes(query));
    if (sort.value !== 'default') matches.sort((a, b) => a.name.localeCompare(b.name) * (sort.value === 'az' ? 1 : -1));
    const cards = matches.slice(0, visible).map(game => {
      const genre = categories.get(game.category);
      const link = document.createElement('a');
      link.href = game.category === 'js13k'
        ? 'https://js13kgames.com/games/' + game.path
        : (game.category === 'web-arcade'
          ? 'https://duysqubix.github.io/web-arcade/'
          : 'https://sausi-7.github.io/games/') + game.path;
      link.target = '_blank';
      link.rel = 'noopener';
      link.className = 'library-game';
      link.style.setProperty('--game-accent', genre.color);
      const label = document.createElement('small');
      label.textContent = genre.label;
      const title = document.createElement('strong');
      title.textContent = game.name;
      const description = document.createElement('span');
      description.textContent = game.description;
      link.append(label, title);
      if (game.description) link.append(description);
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onPlay('community:' + game.slug, {
          name: game.name,
          fallbackUrl: link.href,
          url: game.category === 'js13k' ? 'https://play.js13kgames.com/' + game.path + '/' : link.href
        });
      });
      return link;
    });
    grid.replaceChildren(...cards);
    status.textContent = matches.length ? `Showing ${cards.length} of ${matches.length} games` : 'No games match your search.';
    more.hidden = visible >= matches.length;
  }
  function reset() { visible = pageSize; render(); }
  search.addEventListener('input', reset);
  category.addEventListener('change', reset);
  sort.addEventListener('change', reset);
  more.addEventListener('click', () => {
    const firstNew = visible;
    visible += pageSize;
    render();
    grid.children[firstNew]?.focus();
  });
  render();
  return section;
}
