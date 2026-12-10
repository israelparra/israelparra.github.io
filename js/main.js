/* ==========================================================
   Israel Parra Cámara — motion & interaction
   GSAP + ScrollTrigger + SplitText + Lenis
   ========================================================== */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const loader = $('.loader');

  // Always open on the hero: the intro is designed for the top of the page,
  // and a restored scroll position leaves the photo under the nav.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const toTop = () => {
    if (location.hash) return;
    window.scrollTo(0, 0);
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true, force: true });
  };
  toTop();
  window.addEventListener('load', toTop);
  window.addEventListener('pageshow', toTop);
  window.addEventListener('beforeunload', () => window.scrollTo(0, 0));

  /* ---------- Things that work without GSAP ---------- */
  initClock();
  initEmailCopy();
  const tabs = initTabs();
  initArchitecture();
  initMenu();
  if (finePointer) { initGlow(); initTilt(); }
  initRecognition();

  // Fail-safe: if the animation libs don't load, never leave the loader up.
  if (!window.gsap || !window.ScrollTrigger) {
    loader && loader.remove();
    document.documentElement.classList.remove('js');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id === '#' || id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      closeMenu();
      lenis.scrollTo(target, { offset: target === 0 ? 0 : -40, duration: 1.4 });
    }));
  }

  initMarquee();

  if (reduce) {
    loader && loader.remove();
    $$('.count').forEach(el => { el.textContent = parseFloat(el.dataset.to).toFixed(parseInt(el.dataset.dec || '0', 10)); });
    $$('.caret').forEach(c => c.remove());
    $$('.tl').forEach(t => t.classList.add('is-on'));
    gsap.set('.timeline__fill', { scaleY: 1 });
    return;
  }

  /* ---------- Loader → Hero ---------- */
  const heroSplit = window.SplitText ? new SplitText('.hero__title .line', { type: 'chars', charsClass: 'char' }) : null;
  const heroChars = heroSplit ? heroSplit.chars : $$('.hero__title .line');

  gsap.set(heroChars, { yPercent: 115 });
  gsap.set('.hero__fade', { autoAlpha: 0, y: 24 });
  gsap.set('.hero__photo-inner', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.hero__photo img', { scale: 1.3 });
  gsap.set('.hero__glow', { autoAlpha: 0, scale: .6 });
  gsap.set('.nav', { yPercent: -100 });

  const num = $('.loader__num');
  const counter = { v: 0 };
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .from('.loader__name span', { yPercent: 110, duration: .6, stagger: .05 })
    .to(counter, { v: 100, duration: .7, ease: 'power2.inOut', onUpdate: () => { num.textContent = Math.round(counter.v); } }, 0)
    .to('.loader__name span', { yPercent: -110, duration: .4, stagger: .03, ease: 'expo.in' }, .7)
    .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: .8, ease: 'expo.inOut' }, .85)
    .set(loader, { display: 'none' })
    .to('.hero__photo-inner', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut' }, 1.0)
    .to('.hero__photo img', { scale: 1, duration: 1.8 }, 1.1)
    .to('.hero__glow', { autoAlpha: 1, scale: 1, duration: 2, ease: 'power2.out' }, 1.1)
    .to(heroChars, { yPercent: 0, duration: 1.1, stagger: .022 }, 1.15)
    .to('.hero__fade', { autoAlpha: 1, y: 0, duration: .9, stagger: .06 }, 1.45)
    .to('.nav', { yPercent: 0, duration: .8 }, 1.4)
    .set('.nav', { clearProps: 'transform' });

  const skipIntro = () => { if (intro.isActive()) intro.progress(1); };
  ['wheel', 'touchmove', 'keydown'].forEach(ev => window.addEventListener(ev, skipIntro, { once: true, passive: true }));

  /* ---------- Scroll-linked chrome ---------- */
  gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  const nav = $('.nav');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      const y = self.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      nav.classList.toggle('is-hidden', y > 400 && y > lastY && !intro.isActive());
      lastY = y;
    }
  });
  gsap.to('.hero__photo img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__text', { yPercent: -18, autoAlpha: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });

  /* ---------- Titles: masked line reveal ---------- */
  $$('.reveal-title').forEach(el => {
    let targets = el;
    if (window.SplitText) targets = new SplitText(el, { type: 'lines', mask: 'lines', linesClass: 'ln' }).lines;
    gsap.from(targets, { yPercent: 130, duration: 1.3, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  /* ---------- Staggered fade-ups ---------- */
  [
    ['.beat', '.case__story'],
    ['.fact', '.cana__facts'],
    ['.contact__lead, .contact__mail, .contact__links, .contact .eyebrow', '.contact'],
    ['.stack__label, .marquee', '.stack'],
    ['.edu__row', '.edu']
  ].forEach(([sel, trig]) => {
    $$(trig).forEach(t => {
      const items = $$(sel, t);
      if (items.length) gsap.from(items, { y: 36, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: .04, scrollTrigger: { trigger: t, start: 'top 85%' } });
    });
  });
  ScrollTrigger.batch('.case__sub, .case__meta, .tags li, .case__links, .gallery__foot', {
    start: 'top 92%',
    onEnter: b => gsap.from(b, { y: 28, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .04 })
  });
  gsap.from('.contact__title .line > *', { yPercent: 130, duration: 1.4, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.contact__title', start: 'top 85%' } });

  /* ---------- Impact counters ---------- */
  $$('.count').forEach(el => {
    const to = parseFloat(el.dataset.to), dec = parseInt(el.dataset.dec || '0', 10), o = { v: 0 };
    el.textContent = (0).toFixed(dec);
    gsap.to(o, { v: to, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' }, onUpdate: () => { el.textContent = o.v.toFixed(dec); } });
  });
  gsap.from('.stat', { y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.impact', start: 'top 90%' } });

  /* ---------- Terminal ---------- */
  initTerminal();
  gsap.from('.showcase', { clipPath: 'inset(10% 6% 10% 6% round 14px)', autoAlpha: 0, y: 60, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.case__visual', start: 'top 80%' } });

  /* ---------- CANACINTRA walkthrough: step list drives a small preview on desktop ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const steps = $$('.walk__step'), screens = $$('.walk__screen');
    const url = $('.walk__url'), count = $('.walk__count b');
    let cur = 0, timer;
    const show = i => {
      if (i === cur) return;
      const prev = screens[cur];
      prev.classList.add('is-leaving');
      clearTimeout(timer);
      timer = setTimeout(() => screens.forEach(s => s.classList.remove('is-leaving')), 900);
      steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
      screens.forEach((s, k) => s.classList.toggle('is-active', k === i));
      url.textContent = screens[i].dataset.url;
      count.textContent = String(i + 1).padStart(2, '0');
      cur = i;
    };
    steps.forEach((s, k) => {
      $('.walk__btn', s).addEventListener('click', () => show(k));
      s.addEventListener('mouseenter', () => { if (finePointer) show(k); });
    });
    gsap.from('.walk__step', { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.walk', start: 'top 80%' } });
    gsap.from('.walk__stage', { y: 50, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.walk', start: 'top 80%' } });
    return () => clearTimeout(timer);
  });
  mm.add('(max-width: 900px)', () => {
    $$('.walk__step').forEach(s => gsap.from(s, { y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 88%' } }));
  });

  /* ---------- Recognition: expanding panels ---------- */
  gsap.from('.rec__item', { y: 90, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.rec', start: 'top 80%' } });

  /* ---------- Experience: timeline ---------- */
  gsap.to('.timeline__fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 65%', scrub: .4 } });
  $$('.tl').forEach(tl => {
    ScrollTrigger.create({ trigger: tl, start: 'top 65%', onToggle: s => tl.classList.toggle('is-on', s.isActive || s.progress === 1), end: 'max' });
    gsap.from(tl.querySelector('.tl__card'), { x: 60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: tl, start: 'top 82%' } });
    gsap.from(tl.querySelector('.tl__date'), { y: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: tl, start: 'top 82%' } });
  });

  /* ---------- Magnetic buttons ---------- */
  if (finePointer) {
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .25);
        yTo((e.clientY - r.top - r.height / 2) * .35);
      });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ==========================================================
     Helpers
     ========================================================== */
  function initMarquee() {
    $$('.marquee').forEach(m => {
      const track = $('.marquee__track', m);
      const items = [...track.children];
      items.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      if (reduce) return;
      const dir = parseFloat(m.dataset.dir || '-1');
      const tween = gsap.fromTo(track, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, duration: 42, ease: 'none', repeat: -1 });
      let boost = 1;
      ScrollTrigger.create({
        onUpdate: self => { boost = 1 + Math.min(4, Math.abs(self.getVelocity()) / 400); }
      });
      gsap.ticker.add(() => {
        const target = m.matches(':hover') ? .15 : boost;
        tween.timeScale(tween.timeScale() + (target - tween.timeScale()) * .08);
        boost += (1 - boost) * .05;
      });
    });
  }

  function initTerminal() {
    const cmd = $('.t-cmd'), out = $('.t-out'), body = $('.terminal__body');
    if (!cmd || !out) return;
    const text = cmd.dataset.text;
    const lines = out.innerHTML.split('\n');
    out.innerHTML = lines.map((l, i) => `<span class="tl-line">${l}${i < lines.length - 1 ? '\n' : ''}</span>`).join('');
    const ls = $$('.tl-line', out);
    cmd.textContent = '';
    gsap.set(ls, { autoAlpha: 0 });
    const o = { i: 0 };
    const follow = () => { body.scrollTop = body.scrollHeight; };
    gsap.timeline({ scrollTrigger: { trigger: '.terminal', start: 'top 88%' } })
      .to(o, { i: text.length, duration: 1.1, ease: 'none', delay: .1, onUpdate: () => { cmd.textContent = text.slice(0, Math.round(o.i)); } })
      .set('.caret', { display: 'none' }, '+=.3')
      .to(ls[0], { autoAlpha: 1, duration: .2 })
      .to(ls[1], { autoAlpha: 1, duration: .2 }, '+=.5')
      .to(ls.slice(2), { autoAlpha: 1, duration: .05, stagger: { each: .06, onComplete: follow } }, '+=.4')
      .to(body, { scrollTop: 0, duration: 1.4, ease: 'power3.inOut' }, '+=1.4')
      .add(() => tabs && tabs.nudge(), '+=1.2');
  }

  function initArchitecture() {
    const board = $('.uml__board');
    if (!board) return;
    const pkgs = $$('.pkg', board);
    const wires = $$('.wire', board).map(w => ({ el: w, ids: w.dataset.ids.split(' ') }));
    const info = { num: $('.uml__num'), name: $('.uml__name'), desc: $('.uml__desc') };
    const order = ['orch', 'scan', 'detect', 'fal', 'config', 'build', 'prep', 'core', 'phe', 'lambda'];
    const byId = Object.fromEntries(pkgs.map(p => [p.dataset.id, p]));
    let step = order.indexOf('core'), auto = true, visible = false, resumeT;

    // Mobile: readable list instead of the tiny diagram
    const list = document.createElement('div');
    list.className = 'uml__list';
    pkgs.forEach(p => {
      const b = document.createElement('button');
      b.className = 'uml__item';
      b.dataset.id = p.dataset.id;
      const nm = p.querySelector('strong').innerHTML.replace(/<br\s*\/?>/g, ' ');
      b.innerHTML = '<b>' + p.dataset.num + '</b><strong>' + nm + '</strong><small>' + p.dataset.iface + '</small><p>' + p.dataset.desc + '</p>';
      b.addEventListener('click', () => { pause(); resume(); step = order.indexOf(p.dataset.id); show(p.dataset.id); });
      list.appendChild(b);
    });
    $('.uml').appendChild(list);
    const items = $$('.uml__item', list);

    const show = id => {
      const p = byId[id];
      const linked = new Set();
      wires.forEach(w => {
        const on = w.ids.includes(id);
        w.el.classList.toggle('is-lit', on);
        if (on) w.ids.forEach(x => linked.add(x));
      });
      pkgs.forEach(x => {
        x.classList.toggle('is-active', x === p);
        x.classList.toggle('is-linked', linked.has(x.dataset.id) && x !== p);
      });
      board.classList.add('has-focus');
      items.forEach(it => it.classList.toggle('is-active', it.dataset.id === id));
      const apply = () => {
        info.num.textContent = p.dataset.num + ' / 10';
        info.name.innerHTML = p.querySelector('strong').innerHTML.replace(/<br\s*\/?>/g, ' ') + ' <span class="mono uml__iface">' + p.dataset.iface + '</span>';
        info.desc.textContent = p.dataset.desc;
      };
      if (window.gsap && !reduce) {
        gsap.timeline()
          .to('.uml__info > *', { autoAlpha: 0, y: -6, duration: .16, onComplete: apply })
          .to('.uml__info > *', { autoAlpha: 1, y: 0, duration: .35, ease: 'expo.out' });
      } else apply();
    };

    const pause = () => { auto = false; clearTimeout(resumeT); };
    const resume = () => { clearTimeout(resumeT); resumeT = setTimeout(() => { auto = true; }, 5000); };
    pkgs.forEach(p => {
      const go = () => { pause(); step = order.indexOf(p.dataset.id); show(p.dataset.id); };
      p.addEventListener('mouseenter', go);
      p.addEventListener('focus', go);
      p.addEventListener('click', go);
    });
    board.addEventListener('mouseleave', resume);
    board.addEventListener('focusout', resume);

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: .3 }).observe($('.uml'));
    show('core');
    if (!reduce) setInterval(() => {
      if (!auto || !visible) return;
      step = (step + 1) % order.length;
      show(order[step]);
    }, 2400);

    // 3D tilt following the pointer
    if (finePointer && !reduce) {
      const stage = $('.uml__stage');
      stage.addEventListener('mousemove', e => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        board.style.transform = `rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg)`;
      });
      stage.addEventListener('mouseleave', () => { board.style.transform = ''; });
    }
  }

  function initTabs() {
    const wrap = $('.tabs');
    if (!wrap) return null;
    const btns = $$('.tab', wrap), ink = $('.tabs__ink', wrap);
    let touched = false, revealed = false;
    const place = btn => {
      ink.style.width = btn.offsetWidth + 'px';
      ink.style.transform = 'translateX(' + (btn.offsetLeft - 3) + 'px)';
    };
    const select = (name, byUser) => {
      if (byUser) touched = true;
      btns.forEach(b => {
        const on = b.dataset.tab === name;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on);
        if (on) { b.classList.remove('is-nudge'); place(b); }
      });
      $$('.pane').forEach(p => {
        const on = p.dataset.pane === name;
        p.hidden = !on;
        if (on && window.gsap && !reduce) gsap.fromTo(p, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'expo.out' });
      });
      if (name === 'arch' && !revealed && window.gsap && !reduce) {
        revealed = true;
        gsap.fromTo('.pkg', { autoAlpha: 0 }, { autoAlpha: 1, duration: .7, stagger: .06, ease: 'power3.out', clearProps: 'opacity,visibility' });
        gsap.fromTo('.wire', { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, stagger: .05, delay: .3, clearProps: 'opacity,visibility' });
      }
    };
    btns.forEach(b => b.addEventListener('click', () => select(b.dataset.tab, true)));
    wrap.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = btns.findIndex(b => b.classList.contains('is-active'));
      const n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
      n.focus(); select(n.dataset.tab, true);
    });
    new ResizeObserver(() => place(btns.find(b => b.classList.contains('is-active')))).observe(wrap);
    // After the terminal finishes, move on to the architecture unless the visitor already chose a tab
    const nudge = () => {
      if (touched) return;
      const arch = btns.find(b => b.dataset.tab === 'arch');
      arch.classList.add('is-nudge');
      setTimeout(() => { if (!touched) select('arch', false); }, 1600);
    };
    return { select, nudge };
  }

  function initMenu() {
    const burger = $('.burger'), menu = $('.menu');
    if (!burger || !menu) return;
    const set = open => {
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', !open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => set(!menu.classList.contains('is-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    window.closeMenu = () => set(false);
  }
  function closeMenu() { if (window.closeMenu) window.closeMenu(); }

  function initRecognition() {
    const items = $$('.rec__item');
    if (!items.length) return;
    const open = item => items.forEach(it => {
      const on = it === item;
      it.classList.toggle('is-open', on);
      $('.rec__tab', it).setAttribute('aria-expanded', on);
    });
    items.forEach(it => {
      $('.rec__tab', it).addEventListener('click', () => open(it));
      it.addEventListener('mouseenter', () => { if (finePointer && window.innerWidth > 900) open(it); });
    });
    $$('[data-rec]').forEach(a => a.addEventListener('click', () => open(items[+a.dataset.rec])));
  }

  function initTilt() {
    if (reduce) return;
    $$('.tilt').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) scale(1.02)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  function initGlow() {
    $$('.glow').forEach(el => el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
  }

  function initClock() {
    const el = $('.clock');
    if (!el) return;
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Hermosillo', hour: '2-digit', minute: '2-digit', hour12: false });
    const tick = () => { el.textContent = fmt.format(new Date()); };
    tick(); setInterval(tick, 30000);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }

  function initEmailCopy() {
    const btn = $('.contact__mail');
    if (!btn) return;
    const hint = $('.contact__hint', btn);
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      if (await copyText(email)) hint.textContent = 'Copied ✓';
      else { window.location.href = 'mailto:' + email; return; }
      setTimeout(() => { hint.textContent = 'Click to copy'; }, 2200);
    });
    const tel = $('.contact__tel');
    if (!tel || !finePointer) return;
    const val = $('span:not(.mono)', tel), arrow = $('i', tel);
    arrow.textContent = '⧉';
    tel.title = 'Click to copy';
    tel.addEventListener('click', async e => {
      e.preventDefault();
      if (await copyText(tel.dataset.tel)) val.textContent = 'Copied ✓';
      else { window.location.href = tel.href; return; }
      setTimeout(() => { val.textContent = tel.dataset.tel; }, 2000);
    });
  }
})();
