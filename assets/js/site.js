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

  // Member filter
  const filter = $('filter');
  if (filter) {
    filter.hidden = false;
    const buttons = [...filter.children], groups = [...document.querySelectorAll('.group')];
    const pick = team => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.team === team));
      groups.forEach(g => { g.hidden = team !== '' && g.id !== team; });
    };
    filter.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.team); });
    const wanted = location.hash.slice(1);
    if (groups.some(g => g.id === wanted)) { pick(wanted); scrollTo(0, 0); }
  }
}
