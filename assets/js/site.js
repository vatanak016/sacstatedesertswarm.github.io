{
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  root.classList.add('js');

  // Phone menu and SAE dropdown
  const menu = $('menu'), nav = $('nav'), sae = $('sae');
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => { if (!sae.contains(e.target)) sae.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (sae.open) { sae.open = false; sae.querySelector('summary').focus(); }
    else if (nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Home slides: scrolling picks the slide, the stylesheet plays the fades
  const box = $('slides');
  if (box && root.classList.contains('deck')) {
    const slides = [...box.querySelectorAll('.slide')];
    const dots = [...$('dots').children];
    const step = () => box.offsetHeight / slides.length;
    let now = -1;
    const show = () => {
      const i = Math.max(0, Math.min(slides.length - 1, Math.round(scrollY / step())));
      if (i === now) return;
      now = i;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      dots.forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    };
    slides.forEach((s, k) => {
      const mark = document.createElement('i');
      mark.className = 'snap';
      mark.style.top = `calc(${k} * 100% / ${slides.length})`;
      box.append(mark);
    });
    root.style.scrollPaddingTop = $('slides').offsetTop + 'px';
    dots.forEach((d, k) => d.addEventListener('click', () => scrollTo({ top: k * step() })));
    // Wait for the first photo, but never longer than three seconds
    const first = slides[0].querySelector('img');
    Promise.race([first.decode().catch(() => {}), new Promise(r => setTimeout(r, 3000))]).then(() => {
      show();
      addEventListener('scroll', show, { passive: true });
      addEventListener('resize', show);
    });
  }

  // Members page: graduates move to Alumni, then teams can be filtered
  const filter = $('filter');
  if (filter) {
    const d = new Date();
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const alumni = $('alumni');
    const past = [...document.querySelectorAll('.id[data-graduates]')].filter(c => c.dataset.graduates.slice(0, 7) < month);
    past.sort((a, b) => b.dataset.graduates.localeCompare(a.dataset.graduates));
    for (const card of past) {
      card.querySelector('.where').textContent = `Class of ${card.dataset.graduates.slice(0, 4)}`;
      const team = document.createElement('li');
      team.textContent = card.dataset.team;
      card.querySelector('.tags').prepend(team);
      alumni.querySelector('.cards').append(card);
    }

    const buttons = [...filter.children], groups = [...document.querySelectorAll('.group')];
    for (const g of groups) {
      g.querySelector('.none').hidden = g.querySelector('.id') !== null;
      const list = g.querySelector('details');
      if (!list) continue;
      const n = list.querySelectorAll('.id').length;
      list.hidden = n === 0;
      const label = list.querySelector('summary');
      const say = () => { label.textContent = list.open ? 'Click to hide members' : `Click to see ${n} ${n === 1 ? 'member' : 'members'}`; };
      say();
      list.addEventListener('toggle', say);
    }

    filter.hidden = false;
    const pick = team => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.team === team));
      groups.forEach(g => {
        g.hidden = team !== '' && g.id !== team;
        g.classList.toggle('only', g.id === team);
        const list = g.querySelector('details');
        if (list) list.open = g.id === team;
      });
    };
    filter.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.team); });
    const wanted = location.hash.slice(1);
    if (groups.some(g => g.id === wanted)) { pick(wanted); scrollTo(0, 0); }
  }
}
