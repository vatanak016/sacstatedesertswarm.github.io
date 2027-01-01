{
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  root.classList.add('js');

  // Phone menu and the menu under each tab, one open at a time
  const menu = $('menu'), nav = $('nav'), drops = [...document.querySelectorAll('.drop')];
  const setMenu = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    const link = e.target.closest('.drop a');
    drops.forEach(d => { if (link || !d.contains(e.target)) d.open = false; });
    if (link) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = drops.find(d => d.open);
    if (open) { open.open = false; open.querySelector('summary').focus(); }
    else if (nav.classList.contains('open')) { setMenu(false); menu.focus(); }
  });

  // Competition calendar: fade past dates and mark the next one
  const tree = $('tree');
  if (tree) {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dates = [...tree.children];
    dates.forEach(li => li.classList.toggle('past', li.dataset.date < today));
    dates.find(li => li.dataset.date >= today)?.classList.add('next');

    // On a touch screen the first tap shows the pop-up and the second opens the PDF
    let shown = null, touch = false;
    tree.addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; });
    tree.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a || !touch || shown === a) return;
      e.preventDefault();
      a.focus();
      shown = a;
    });
    tree.addEventListener('focusout', () => { shown = null; });
  }

  // Home slides: the scroll position blends each picture over the last one
  const box = $('slides');
  if (box && root.classList.contains('deck')) {
    const stage = $('stage'), slider = $('slider');
    const slides = [...box.querySelectorAll('.slide')].map(el => ({
      el, img: el.querySelector('img'), boxes: el.querySelectorAll('.card,.tree'), title: el.querySelector('h1,h2').textContent
    }));
    const last = slides.length - 1;
    const step = () => (box.offsetHeight - stage.offsetHeight) / last;
    const wanted = () => Math.max(0, Math.min(last, scrollY / step()));
    // 0 before a, 1 after b, with a soft start and end
    const ramp = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    const draw = x => {
      slides.forEach((s, k) => {
        const d = x - k; // -1 is one slide early, 0 is in place, 1 is one slide late
        const picture = k === 0 ? 1 : ramp(d, -0.8, -0.25);
        const covered = k < last && d >= 0.75;
        const arrive = k === 0 ? 1 : ramp(d, -0.4, -0.08);
        const leave = k === last ? 0 : ramp(d, 0.1, 0.42);
        s.el.style.visibility = picture > 0 && !covered ? 'visible' : 'hidden';
        s.img.style.opacity = picture;
        for (const { style } of s.boxes) {
          style.opacity = arrive * (1 - leave);
          style.transform = `translateY(${(1 - arrive) * 40 - leave * 40}px)`;
          style.visibility = arrive * (1 - leave) > 0.01 ? 'inherit' : 'hidden';
        }
      });
      if (!slider.matches(':active')) slider.value = x;
      slider.setAttribute('aria-valuetext', slides[Math.round(x)].title);
    };

    // Glide towards the scroll position so mouse wheel steps look smooth
    let at = wanted(), before = 0, moving = false;
    const glide = now => {
      const goal = wanted();
      at += (goal - at) * (1 - Math.exp(-Math.min(now - before, 50) / 90));
      before = now;
      if (Math.abs(goal - at) < 0.0005) { at = goal; moving = false; }
      draw(at);
      if (moving) requestAnimationFrame(glide);
    };
    const go = () => {
      if (moving) return;
      moving = true;
      before = performance.now();
      requestAnimationFrame(glide);
    };
    draw(at);
    addEventListener('scroll', go, { passive: true });
    addEventListener('resize', go);
    slider.addEventListener('input', () => scrollTo(0, slider.value * step()));
    slider.addEventListener('keydown', e => {
      const here = Math.round(wanted());
      const to = { ArrowDown: here + 1, ArrowRight: here + 1, PageDown: here + 1, ArrowUp: here - 1, ArrowLeft: here - 1, PageUp: here - 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      scrollTo(0, Math.max(0, Math.min(last, to)) * step());
    });

    // #calendar goes to the slide with the calendar
    const calendar = () => {
      const k = slides.findIndex(s => s.el.classList.contains('dated'));
      if (location.hash === '#calendar' && k > 0) scrollTo(0, k * step());
    };
    calendar();
    addEventListener('load', calendar);
    addEventListener('hashchange', calendar);

    // Wait for the first photo, but never longer than three seconds
    Promise.race([slides[0].img.decode().catch(() => {}), new Promise(r => setTimeout(r, 3000))]).then(() => stage.classList.add('ready'));
  }

  // Load the moving clip after everything else so the page opens fast
  addEventListener('load', () => document.querySelectorAll('source[data-srcset]').forEach(s => { s.srcset = s.dataset.srcset; }));

  // Members page: graduates move to Alumni, then the list can be filtered by year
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
    // A view is empty for everyone, a year or a team. The first year is the current team.
    const pick = view => {
      const current = view === buttons[1].dataset.view;
      const past = !current && /^\d{4}$/.test(view);
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
      groups.forEach(g => {
        g.hidden = view !== '' && g.id !== view && !(current && g !== alumni) && !(past && g === alumni);
        g.classList.toggle('only', g.id === view);
        const list = g.querySelector('details');
        if (list) list.open = g.id === view;
      });
      alumni.querySelectorAll('.id').forEach(c => { c.hidden = past && c.dataset.graduates.slice(0, 4) !== view; });
    };
    filter.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.view); });
    // Links such as members.html#brakes open that team
    const follow = () => {
      const wanted = location.hash.slice(1);
      if (wanted === 'everyone') pick('');
      else if (groups.some(g => g.id === wanted) || buttons.some(b => wanted && b.dataset.view === wanted)) pick(wanted);
      else return;
      scrollTo(0, 0);
    };
    follow();
    addEventListener('hashchange', follow);
  }
}
