/* motion2.js — scroll choreography v2 for Hero, Results, Services, Process.
   Loads after GSAP + ScrollTrigger + the inline script. If GSAP is missing the page stays static and readable. */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------------- HERO ---------------- */
  (function hero() {
    const hero = $('.hero'); if (!hero) return;

    // HUD: whole-page scroll percentage
    const hud = $('#hudScroll');
    if (hud) ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: s => { hud.textContent = 'Scroll ' + String(Math.round(s.progress * 100)).padStart(2, '0') + '%'; }
    });

    if (reduce) return;

    // headline: every letter rises out of a mask
    const h1 = $('h1', hero);
    if (h1) {
      h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
      const wrap = root => [...root.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          if (!n.textContent.trim()) return;
          const f = document.createDocumentFragment();
          n.textContent.trim().split(/\s+/).forEach(w => {
            const hw = document.createElement('span'); hw.className = 'hw'; hw.setAttribute('aria-hidden', 'true');
            [...w].forEach(ch => { const c = document.createElement('span'); c.className = 'hc'; c.textContent = ch; hw.appendChild(c); });
            f.appendChild(hw);
          });
          n.replaceWith(f);
        } else if (n.nodeType === 1) wrap(n);
      });
      wrap(h1);
      h1.classList.remove('reveal'); h1.style.cssText += ';opacity:1;transform:none;transition:none';
    }

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .1 });
    tl.from('.hc', { yPercent: 118, rotate: 7, duration: 1.4, stagger: .04 }, 0)
      .fromTo('.hero-photo', { clipPath: 'inset(100% 0% 0% 0% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath' }, .1)
      .from('.hero-photo img', { scale: 1.3, yPercent: 10, duration: 2 }, .1)
      .from('.fchip', { scale: .3, opacity: 0, duration: 1.1, ease: 'back.out(1.9)', stagger: .15 }, 1)
      .from('.hud span', { opacity: 0, y: -10, duration: .9, stagger: .12 }, .5);

    // floating cards count up
    $$('.fchip b[data-count]').forEach(b => {
      const o = { v: 0 };
      gsap.to(o, { v: +b.dataset.count, duration: 2.4, ease: 'expo.out', delay: 1.3,
        onUpdate() { b.textContent = Math.round(o.v) + (b.dataset.suffix || ''); } });
    });

    // pointer parallax: each layer drifts at its own depth
    if (fine) {
      const layers = [['.fchip.c1', -34, -26], ['.fchip.c2', 40, 28], ['.fchip.c3', -24, 34], ['.hero-photo img', 16, 10]];
      const setters = layers.map(([sel, mx, my]) => {
        const el = $(sel); if (!el) return null;
        return { mx, my, x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }) };
      }).filter(Boolean);
      hero.addEventListener('pointermove', e => {
        const px = e.clientX / innerWidth - .5, py = e.clientY / innerHeight - .5;
        setters.forEach(s => { s.x(px * s.mx); s.y(py * s.my); });
      });
    }

    // leaving the hero: copy lifts away, photo shrinks back, cards peel off at different speeds
    const out = { trigger: hero, start: 'top top', end: 'bottom 25%', scrub: true };
    gsap.to('.hero-left', { yPercent: -14, opacity: 0, ease: 'none', scrollTrigger: out });
    gsap.to('.hero-photo', { yPercent: -7, scale: .93, ease: 'none', scrollTrigger: out });
    gsap.to('.fchip.c1', { y: -150, ease: 'none', scrollTrigger: out });
    gsap.to('.fchip.c2', { y: -90, ease: 'none', scrollTrigger: out });
    gsap.to('.fchip.c3', { y: -220, ease: 'none', scrollTrigger: out });
  })();

  /* ---------------- MARQUEE: scroll speed drives belt speed ---------------- */
  (function marquee() {
    const track = $('.marquee-track'); if (!track || reduce) return;
    let rate = 1, anim = null;
    ScrollTrigger.create({ onUpdate: s => { rate = Math.max(rate, 1 + Math.min(9, Math.abs(s.getVelocity()) / 240)); } });
    gsap.ticker.add(() => {
      rate += (1 - rate) * .05;
      anim = anim || track.getAnimations()[0];
      if (anim) anim.updatePlaybackRate(rate);
    });
  })();

  /* ---------------- RESULTS: spotlight + tilt on each card ---------------- */
  (function results() {
    if (reduce || !fine) return;
    $$('#projects .project-card').forEach(card => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3.out' });
      gsap.set(card, { transformPerspective: 1000 });
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (x * 100) + '%'); card.style.setProperty('--my', (y * 100) + '%');
        ry((x - .5) * 7); rx(-(y - .5) * 7);
      });
      card.addEventListener('pointerleave', () => { ry(0); rx(0); });
    });
  })();

  /* ---------------- SERVICES: stage reacts to every panel ---------------- */
  (function services() {
    const root = $('#services'); if (!root || reduce) return;
    const stage = $('.stage', root);
    const tones = ['#0A0F0E', '#0F2118', '#0A0F0E', '#14261C', '#0A0F0E', '#0F2118', '#0A0F0E'];
    $$('.panel', root).forEach((panel, i) => {
      // big outlined numeral drifts at its own speed
      gsap.fromTo(panel, { '--gn': '90px' }, { '--gn': '-90px', ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true } });
      // stage flips in from alternating sides whenever its panel takes over
      new MutationObserver(ms => ms.forEach(m => {
        if (!panel.classList.contains('in') || /\bin\b/.test(m.oldValue || '')) return;
        const dir = i % 2 ? 1 : -1;
        gsap.fromTo(stage, { rotationY: 20 * dir, rotationX: 7, scale: .9, yPercent: 3 },
          { rotationY: 0, rotationX: 0, scale: 1, yPercent: 0, duration: 1.3, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(stage, { backgroundColor: tones[i % tones.length], duration: .9, ease: 'power2.out' });
      })).observe(panel, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    });
    // gentle pointer tilt on the stage
    if (fine) {
      const col = $('.stage-col', root);
      const ry = gsap.quickTo(stage, 'rotationY', { duration: .8, ease: 'power3.out' });
      const rx = gsap.quickTo(stage, 'rotationX', { duration: .8, ease: 'power3.out' });
      col.addEventListener('pointermove', e => {
        const r = col.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 12); rx(-((e.clientY - r.top) / r.height - .5) * 10);
      });
      col.addEventListener('pointerleave', () => { ry(0); rx(0); });
    }
  })();

  /* ---------------- PROCESS: giant step number + window that swings into place ---------------- */
  (function process() {
    const sec = $('#process'); if (!sec) return;
    const left = $('.left', sec), cap = $('#p3dCaption'), rail = $$('.rstep', sec);
    if (left && cap) {
      const big = document.createElement('div'); big.className = 'p3d-big'; big.setAttribute('aria-hidden', 'true');
      big.innerHTML = '<span>01</span>'; left.prepend(big);
      const sp = big.firstElementChild;
      new MutationObserver(() => {
        const n = String(Math.max(0, rail.findIndex(r => r.classList.contains('active'))) + 1).padStart(2, '0');
        if (sp.textContent === n) return;
        if (reduce) { sp.textContent = n; return; }
        gsap.killTweensOf(sp);
        gsap.to(sp, { yPercent: -100, opacity: 0, duration: .3, ease: 'power2.in', onComplete() {
          sp.textContent = n; gsap.fromTo(sp, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, ease: 'expo.out' }); } });
      }).observe(cap, { childList: true });
    }
    if (reduce) return;
    gsap.fromTo('#process .screen', { rotationY: -16, rotationX: 9, y: 80, opacity: .15 },
      { rotationY: 0, rotationX: 0, y: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '#p3dScroll', start: 'top 85%', end: 'top 15%', scrub: .6 } });
  })();

  /* ---------------- REST OF THE PAGE ---------------- */
  (function rest() {
    if (reduce) return;
    // career cards rise one after another
    $$('#experience .exp-card').forEach((c, i) => {
      gsap.from(c, { y: 70, opacity: 0, rotate: i % 2 ? 1.5 : -1.5, duration: 1.2, ease: 'expo.out', delay: i * .12,
        scrollTrigger: { trigger: '.exp-cards', start: 'top 82%', once: true } });
    });
    gsap.from('#testimonials .tst-carousel', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: '#testimonials .tst-carousel', start: 'top 85%', once: true } });
    gsap.from('.audit-card', { y: 80, scale: .94, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: '#audit', start: 'top 70%', once: true } });
    // contact: info and form arrive from opposite sides
    const wide = innerWidth > 800;
    gsap.from('.contact-info', wide ? { x: -60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact-wrapper', start: 'top 80%', once: true } }
      : { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.contact-info', start: 'top 88%', once: true } });
    gsap.from('.contact-form', wide ? { x: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact-wrapper', start: 'top 80%', once: true } }
      : { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.contact-form', start: 'top 90%', once: true } });
    // magnetic main buttons
    if (fine) $$('.audit-buttons .btn, .contact-form .btn-primary').forEach(b => {
      const x = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3.out' }), y = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3.out' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  })();

  addEventListener('load', () => ScrollTrigger.refresh());
})();
