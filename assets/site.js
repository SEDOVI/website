(() => {
  // headline word reveal
  let i = 0;
  document.querySelectorAll('[data-split]').forEach(el => {
    el.innerHTML = el.textContent.split(/(\s+)/).map(tok => {
      if (!tok || /^\s+$/.test(tok)) return tok;
      return '<span class="word-wrap"><span class="word" style="--i:' + (i++) + '">' + tok + '</span></span>';
    }).join('');
  });
  const ready = () => requestAnimationFrame(() => document.body.classList.add('ready'));
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
  setTimeout(ready, 1500); // font fallback

  // project rail: an endless row that drifts to the left. With reduced motion it is
  // a plain snap row whose arrows appear only when the projects overflow.
  const rail = document.querySelector('.projects');
  const nav = document.querySelector('.rail-nav');
  if (rail && nav) {
    const prev = nav.querySelector('.prev'), next = nav.querySelector('.next');
    const cards = [...rail.querySelectorAll('.project')];
    const step = () => cards[0].offsetWidth + (parseFloat(getComputedStyle(rail).columnGap) || 0);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    const plain = ac => {
      const sync = () => {
        const max = rail.scrollWidth - rail.clientWidth;
        nav.hidden = max <= 2;
        prev.disabled = rail.scrollLeft <= 2;
        next.disabled = rail.scrollLeft >= max - 2;
      };
      prev.addEventListener('click', () => rail.scrollBy({ left: -step() }), ac);
      next.addEventListener('click', () => rail.scrollBy({ left: step() }), ac);
      rail.addEventListener('scroll', sync, { passive: true, ...ac });
      const ro = new ResizeObserver(sync); ro.observe(rail);
      ac.signal.addEventListener('abort', () => ro.disconnect());
      sync();
    };

    const loop = ac => {
      const SPEED = 50, BEFORE = 2, AFTER = 2; // px per second, copies of the set on each side
      const copy = () => cards.map(card => {
        const c = card.cloneNode(true);
        c.setAttribute('aria-hidden', 'true'); c.inert = true; c.dataset.clone = '';
        return c;
      });
      for (let i = 0; i < BEFORE; i++) rail.prepend(...copy());
      for (let i = 0; i < AFTER; i++) rail.append(...copy());
      rail.classList.add('loop');
      nav.hidden = false; prev.disabled = next.disabled = false;

      let setW = 0, pos = 0, last = 0, hold = 0, t0 = 0, raf = 0, tween = null;
      let hover = false, focus = false, touch = false, px = 0;
      const wrap = x => x < (BEFORE - .5) * setW ? x + setW : x >= (BEFORE + .5) * setW ? x - setW : x;
      const put = x => {
        pos = x; rail.scrollLeft = x; last = rail.scrollLeft;
        rail.style.setProperty('--drift', (last - x).toFixed(2) + 'px'); // the sub-pixel part scrollLeft rounds away
      };
      const measure = () => {
        const old = setW; setW = cards.length * step();
        put(old ? wrap(pos / old * setW) : BEFORE * setW);
      };
      const frame = t => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(t - (t0 || t), 64) / 1000; t0 = t;
        if (Math.abs(rail.scrollLeft - last) > 1.5) { // a swipe, wheel, key or focus moved the row
          pos = last = rail.scrollLeft; hold = t + 1500; tween = null;
          rail.style.setProperty('--drift', '0px');
        }
        if (tween) {
          const k = Math.min((t - tween.start) / 450, 1);
          put(tween.from + (tween.to - tween.from) * (1 - (1 - k) ** 3));
          if (k === 1) { tween = null; hold = t + 2000; if (hover) realign(px); }
        } else if (!hover && !focus && !touch && t >= hold) {
          put(wrap(pos + SPEED * dt));
        }
      };
      const move = dir => { // one card left or right; a second click continues from the first target
        const s = step(), aim = tween ? tween.to : pos, shift = wrap(aim) - aim;
        if (shift) put(pos + shift); // jump a whole set, which looks the same
        const from = aim + shift;
        const to = (dir > 0 ? Math.floor(from / s + .02) + 1 : Math.ceil(from / s - .02) - 1) * s;
        tween = { from: pos, to, start: performance.now() };
      };
      prev.addEventListener('click', () => move(-1), ac);
      next.addEventListener('click', () => move(1), ac);
      // Clones are inert, so their links take no clicks. Under the pointer the row
      // jumps a whole set (which looks the same) to put the real card there.
      const realign = x => {
        if (tween) return;
        const pad = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
        const set = Math.floor(Math.floor((x - rail.getBoundingClientRect().left - pad + pos) / step()) / cards.length);
        if (set !== BEFORE) put(pos + (BEFORE - set) * setW);
      };
      rail.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hover = true; }, ac);
      rail.addEventListener('pointerleave', () => { hover = false; }, ac);
      rail.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') realign(px = e.clientX); }, ac);
      rail.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch = true; realign(e.clientX); }, ac);
      rail.addEventListener('click', e => { // a tap that started on a clone lands on the rail itself
        if (e.target !== rail || !e.clientX) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('a, button');
        if (el && el !== rail && rail.contains(el)) el.click();
      }, ac);
      const lift = () => { touch = false; hold = performance.now() + 1500; };
      rail.addEventListener('pointerup', lift, ac);
      rail.addEventListener('pointercancel', lift, ac);
      rail.addEventListener('focusin', e => { focus = e.target.matches(':focus-visible'); }, ac);
      rail.addEventListener('focusout', e => { if (!rail.contains(e.relatedTarget)) focus = false; }, ac);
      rail.addEventListener('scrollend', () => {
        if (!touch && !focus && !tween && Math.abs(rail.scrollLeft - last) > 1.5) put(wrap(rail.scrollLeft));
      }, ac);

      measure();
      const ro = new ResizeObserver(measure); ro.observe(rail);
      const io = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(raf); t0 = 0;
        if (e.isIntersecting) raf = requestAnimationFrame(frame);
      });
      io.observe(rail);
      ac.signal.addEventListener('abort', () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        rail.querySelectorAll('[data-clone]').forEach(c => c.remove());
        rail.classList.remove('loop'); rail.style.removeProperty('--drift'); rail.scrollLeft = 0;
      });
    };

    let ac;
    const start = () => {
      ac?.abort(); ac = new AbortController();
      (reduce.matches ? plain : loop)({ signal: ac.signal });
    };
    reduce.addEventListener('change', start);
    start();
  }

  // contact form in a dialog; without JS the header link stays a mailto
  const sheet = document.getElementById('contact-form');
  const opener = document.querySelector('.nav .cta');
  if (sheet && opener && sheet.showModal) {
    const form = sheet.querySelector('form'), done = sheet.querySelector('.cf-done');
    const status = form.querySelector('.cf-status'), error = form.querySelector('.cf-error');
    const submit = form.querySelector('[type=submit]');
    opener.addEventListener('click', e => {
      e.preventDefault();
      form.hidden = false; done.hidden = true; error.hidden = true; status.textContent = '';
      sheet.showModal();
      form.querySelector('[name=name]').focus();
    });
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('[data-close]')) sheet.close();
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      submit.disabled = true; error.hidden = true; status.textContent = form.dataset.sending;
      try {
        const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.message || res.status);
        form.reset(); form.hidden = true; done.hidden = false;
        done.querySelector('h2').focus();
      } catch (err) {
        error.hidden = false;
        error.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } finally {
        submit.disabled = false; status.textContent = '';
      }
    });
  }

  // header border once the page scrolls
  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();
