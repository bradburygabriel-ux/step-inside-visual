import { Lenis } from './vendor/lenis/lenis.js';

const { gsap, ScrollTrigger, SplitText } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
if (reduced) document.documentElement.classList.add('reduced');

/* ---------- smooth scroll (Lenis) driven by GSAP's ticker ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, anchors: { offset: -70 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.lenis = lenis;
}

/* ---------- nav ---------- */
const nav = $('#nav');
const toggle = $('.nav-toggle');
let lastY = 0;
const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle('solid', y > window.innerHeight * 0.82);
  if (!nav.classList.contains('open')) nav.classList.toggle('hide', y > lastY && y > window.innerHeight);
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  if (open) nav.classList.remove('hide');
  toggle.setAttribute('aria-expanded', open);
  open ? lenis?.stop() : lenis?.start();
};
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$$('.nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

/* ---------- tour player ---------- */
const player = $('#player'), frame = $('#playerFrame');
let opener = null;
const openTour = (btn) => {
  opener = btn;
  frame.src = btn.dataset.tour;
  $('#playerTitle').textContent = btn.dataset.title + ' · interactive tour';
  $('#playerOpen').href = btn.dataset.tour;
  player.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  lenis?.stop();
  $('#playerClose').focus();
};
const closeTour = () => {
  if (player.hidden) return;
  player.hidden = true;
  frame.src = 'about:blank';
  document.documentElement.style.overflow = '';
  lenis?.start();
  opener?.focus();
};
$$('[data-tour]').forEach((b) => b.addEventListener('click', () => openTour(b)));
$('#playerClose').addEventListener('click', closeTour);
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeTour(); setMenu(false); } });

/* ---------- reels ---------- */
const reels = $$('.reel');
reels.forEach((r) => {
  const v = $('video', r);
  r.addEventListener('click', () => {
    if (v.paused) {
      reels.forEach((o) => { if (o !== r) { $('video', o).pause(); o.classList.remove('playing'); } });
      v.play(); r.classList.add('playing');
    } else { v.pause(); r.classList.remove('playing'); }
  });
});
new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) { $('video', e.target).pause(); e.target.classList.remove('playing'); }
}), { threshold: 0.2 }).observe(reels[0]);
reels.slice(1).forEach((r) => new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) { $('video', e.target).pause(); e.target.classList.remove('playing'); }
}), { threshold: 0.2 }).observe(r));

/* ---------- motion ---------- */
const loader = $('.loader');
if (reduced) {
  loader.remove();
} else {
  document.fonts.ready.then(() => {
    /* intro: logo curtain, then the hero headline rises line by line */
    const title = new SplitText('.hero-title', { type: 'lines', linesClass: 'line-in', mask: 'lines' });
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from(loader.firstElementChild, { opacity: 0, y: 14, duration: 0.7 })
      .to(loader, { yPercent: -100, duration: 1, ease: 'power4.inOut', delay: 0.35 })
      .set(loader, { display: 'none' })
      .to('.hero-media img', { scale: 1, duration: 2.6, ease: 'power2.out' }, '-=1')
      .from(title.lines, { yPercent: 110, duration: 1.3, stagger: 0.12 }, '-=2.1')
      .from('.hero .eyebrow, .hero-sub, .hero-actions, .hero-foot', { opacity: 0, y: 22, duration: 1, stagger: 0.1 }, '-=1.3')
      .from('.nav', { opacity: 0, y: -16, duration: 0.9, clearProps: 'all' }, '-=1.2');

    /* hero drifts as you leave it */
    gsap.to('.hero-media', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* statement: words fill in with the scroll */
    const st = new SplitText('#statement', { type: 'words' });
    gsap.fromTo(st.words, { opacity: 0.14 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '#statement', start: 'top 82%', end: 'bottom 45%', scrub: true },
    });

    /* section headings rise line by line */
    $$('.sec-head h2, .reels-copy h2, .contact-title').forEach((h) => {
      const s = new SplitText(h, { type: 'lines', mask: 'lines' });
      gsap.from(s.lines, { yPercent: 110, duration: 1.2, ease: 'power4.out', stagger: 0.1, scrollTrigger: { trigger: h, start: 'top 88%' } });
    });

    /* pictures open like a door */
    $$('.tour-media, .step-img, .who-img, .reel').forEach((m) => {
      gsap.from(m, { clipPath: 'inset(0 0 100% 0)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: m, start: 'top 90%' } });
      const img = $('img', m);
      if (img) gsap.from(img, { scale: 1.25, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: m, start: 'top 90%' } });
    });

    /* soft rises for copy blocks */
    gsap.utils.toArray('.statement-cols p, .tour-body > *, .step > :not(.step-img), .who-card > :not(.who-img), .reels-copy > :not(h2), .contact-sub, .contact-actions, .quip')
      .forEach((el) => gsap.from(el, { opacity: 0, y: 26, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));

    /* studio work: pinned sideways gallery on larger screens */
    const mm = gsap.matchMedia();
    mm.add('(min-width: 981px)', () => {
      const track = $('#track'), wrap = $('.track-wrap');
      wrap.style.overflow = 'visible';
      const dist = () => track.scrollWidth - window.innerWidth;
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.studio', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      return () => { tween.scrollTrigger?.kill(); tween.kill(); gsap.set(track, { clearProps: 'x' }); wrap.style.overflow = ''; };
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  });
}
