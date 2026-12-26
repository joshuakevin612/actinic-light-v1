/* =========================================================
   ACTINIC LIGHT — interactions & scroll choreography
   GSAP + ScrollTrigger + Lenis
   ========================================================= */

/* ---------------- content ----------------
   Photographs: Chandra Prakash S, from behance.net/actiniclight.
   img/ holds 1800px files, img/sm/ 720px copies. `pos` is the
   object-position used where a frame crops the photograph. */
const FACES = [
  { name: 'Mari Selvaraj', role: 'Film director', src: 'img/mari-02.jpg', pos: '50% 35%' },
  { name: 'Vairamuthu', role: 'Poet · Lyricist', src: 'img/vairamuthu-01.jpg', pos: '62% 40%' },
  { name: 'Nirav Shah', role: 'Cinematographer · window light only', src: 'img/nirav-01.jpg', pos: '55% 40%' },
  { name: 'Arav', role: 'Actor', src: 'img/arav-02.jpg', pos: '50% 30%' },
  { name: 'Vikram Cotah', role: 'CEO, GRT Hotels & Resorts', src: 'img/vikram-01.jpg', pos: '40% 30%' },
];

const CAMPAIGNS = [
  { title: 'Campa × Ajith', tag: 'Campaign', src: 'img/sm/campa-01.jpg', pos: '50% 30%' },
  { title: 'VK Fasteners', tag: 'Product', src: 'img/sm/vk-03.jpg', pos: '50% 50%' },
  { title: 'WIV — Create the Code', tag: 'Fashion', src: 'img/sm/wiv-01.jpg', pos: '50% 40%' },
  { title: 'Insaplex', tag: 'Industrial', src: 'img/sm/insaplex-07.jpg', pos: '50% 50%' },
];

/* As listed on the Behance profile, in the photographer's order. */
const CLIENTS = [
  'Panasonic', 'Toyota Connect', 'Sansone', 'Cigno Nero', 'Aachi Masala', 'Apollo Hospitals',
  'MGM Healthcare', 'Global Hospital', 'Vaya', 'Poorvika', 'Radisson Blu', 'Mangaldeep',
  'CavinKare', 'Butterfly', 'Everest', 'GRT Hotels & Resorts', 'GRT Cloud Kitchen', 'Chettinad Health City',
  'Club Mahindra', 'Naturals', 'Florsheim', 'Cavin’s', 'Salsalito', 'Vijay Shanthi',
  'RMKV', 'Pothys', 'Mahaveers', 'The Chennai Silks', 'PSR Silk Sarees', 'VNH',
  'Faso', 'Aravinth', 'Yasko', 'Ramraj', 'Alaya Cotton', 'Ramachandran Silks',
  'Parthas', 'WIV', 'SKC Silks', 'Sree Kumaran Thangamaligai', 'Pathanjili Silks', 'Pachaiyappa’s Silks',
  'Sri Kumaran Stores', 'Mr. Gold', 'Coir-On', 'Red Box', 'The Chinese Story', 'Nyle Naturals',
  'Fleur Colonie',
];

/* ---------------- setup ---------------- */
gsap.registerPlugin(ScrollTrigger);
// the intro is choreographed from the top: never restore a mid-page scroll on reload
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: .09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

/* anchor links through Lenis */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.6 }) : $(id)?.scrollIntoView();
}));

/* ---------------- build DOM from data ---------------- */
(function buildFaces() {
  const track = $('.faces__track');
  FACES.forEach((f, i) => {
    track.insertAdjacentHTML('beforeend', `
      <figure class="face">
        <div class="face__frame" style="--pos:${f.pos}">
          <img class="face__img" src="${f.src}" alt="${f.name}, ${f.role.toLowerCase()} — portrait by Chandra Prakash S" decoding="async" />
          <img class="face__lit" src="${f.src}" alt="" aria-hidden="true" decoding="async" />
        </div>
        <figcaption class="face__cap">
          <span class="face__name">${f.name}</span>
          <span class="face__role mono">${String(i + 1).padStart(2, '0')} · ${f.role}</span>
        </figcaption>
      </figure>`);
  });
})();

(function buildMarquee() {
  // the full list, split across the two rows that run in opposite directions
  const half = Math.ceil(CLIENTS.length / 2);
  $$('.marquee__inner').forEach((el, r) => {
    const list = r ? CLIENTS.slice(half) : CLIENTS.slice(0, half);
    const html = list.map(n => `<span class="marquee__item">${n}</span>`).join('');
    el.innerHTML = html + html; // doubled for seamless loop
  });
})();

/* split helpers */
function splitWords(el) {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  return $$('.w', el);
}
function splitChars(el) {
  const walk = node => {
    if (node.nodeType === 3) {
      const frag = document.createDocumentFragment();
      [...node.textContent].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'c'; s.textContent = ch === ' ' ? ' ' : ch;
        frag.appendChild(s);
      });
      node.replaceWith(frag);
    } else [...node.childNodes].forEach(walk);
  };
  walk(el);
  return $$('.c', el);
}

/* ---------------- clock ---------------- */
(function clock() {
  const el = $('.js-clock');
  const tick = () => {
    el.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  };
  tick(); setInterval(tick, 10000);
  $('.js-year').textContent = new Date().getFullYear();
})();

/* ---------------- cursor: a six-blade aperture ----------------
   The iris opens over things you can click and snaps shut on
   mousedown, like a shutter firing. */
(function cursor() {
  if (!finePointer) return;
  const c = $('.cursor'), label = $('.cursor__label');
  const hole = $('.cursor__hole'), blades = $('.cursor__blades');
  const xTo = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' });
  const yTo = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' });
  window.addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });

  const iris = { open: .5 };
  let hovering = false;
  const draw = () => {
    const R = 5 + iris.open * 33;               // hole radius; the rim is 47
    const pts = [], lines = [];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = a + Math.PI / 3 * .85;
      const x = R * Math.cos(a), y = R * Math.sin(a);
      pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
      lines.push(`M${x.toFixed(2)} ${y.toFixed(2)}L${(47 * Math.cos(b)).toFixed(2)} ${(47 * Math.sin(b)).toFixed(2)}`);
    }
    hole.setAttribute('points', pts.join(' '));
    blades.setAttribute('d', lines.join(''));
  };
  draw();
  const setOpen = v => gsap.to(iris, { open: v, duration: .6, ease: 'power3.out', onUpdate: draw, overwrite: true });

  // hoverWatch (js/guards.js) checks what is really under the pointer, so the label
  // also clears when the page scrolls away under a still mouse.
  hoverWatch('[data-cursor]', t => {
    hovering = true;
    label.textContent = t.dataset.cursor || '';
    c.classList.add('is-hover');
    c.classList.toggle('has-label', !!t.dataset.cursor);
    setOpen(.92);
  }, (t, next) => {
    if (next) return;
    hovering = false;
    c.classList.remove('is-hover', 'has-label');
    setOpen(.5);
  });
  window.addEventListener('pointerdown', () => {
    gsap.timeline()
      .to(iris, { open: 0, duration: .07, ease: 'power2.in', onUpdate: draw, overwrite: true })
      .to(iris, { open: hovering ? .92 : .5, duration: .45, ease: 'power3.out', onUpdate: draw });
  });
})();

/* ---------------- magnetic ---------------- */
$$('.magnetic').forEach(el => {
  if (!finePointer) return;
  const xTo = gsap.quickTo(el, 'x', { duration: .8, ease: 'elastic.out(1, .4)' });
  const yTo = gsap.quickTo(el, 'y', { duration: .8, ease: 'elastic.out(1, .4)' });
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * .4);
    yTo((e.clientY - r.top - r.height / 2) * .4);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
});

/* ---------------- hero key light ---------------- */
if (!finePointer) $('.hero__tag').lastChild.textContent = ' Tap to move the light';
const keylight = window.KeyLight ? KeyLight($('.hero__canvas')) : null;

/* ---------------- loader: light meter + iris ---------------- */
(function loader() {
  const blades = $$('.shutter span');
  const count = $('.loader__count');
  const meter = { v: 0 };
  const state = blades.map(() => ({ d: 0, r: 0 }));
  const paint = () => blades.forEach((b, i) => {
    const s = state[i];
    b.style.transform = `rotate(${i * 60 + s.r}deg) translate(${s.d}vmax, ${s.d}vmax)`;
  });
  paint();
  keylight?.setPower(0);

  const tl = gsap.timeline({
    onComplete() {
      document.body.classList.remove('is-loading');
      $('.loader').remove();
      lenis?.start();
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      const __y = window.scrollMemory?.y; if (__y) { lenis ? lenis.scrollTo(__y, { immediate: true, force: true }) : window.scrollTo(0, __y); ScrollTrigger.update(); }   // Back button: return to where the visitor was
    },
  });
  // the meter settles from −4 stops underexposed to a correct exposure
  tl.to(meter, {
    v: 1, duration: reduced ? .2 : 1.8, ease: 'power2.inOut',
    onUpdate: () => {
      const n = 4 - meter.v * 4;
      count.textContent = n < .05 ? '±0.0 EV' : `−${n.toFixed(1)} EV`;
    },
  })
    .to('.loader__meter', { autoAlpha: 0, duration: .3 })
    .add(() => keylight?.setPower(1))
    .to(state, { d: 70, r: 35, duration: 1.4, ease: 'expo.inOut', onUpdate: paint, stagger: 0 }, '<')
    .from('.nav', { yPercent: -100, autoAlpha: 0, duration: 1, ease: 'expo.out' }, '-=.6')
    .from('.hero__meta > *, .hero__scroll', { y: 30, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .1 }, '<');
})();

/* everything below is scroll choreography */
if (!reduced) {

  /* hero: dim the key light & drift as we leave */
  ScrollTrigger.create({
    trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true,
    onUpdate: s => keylight?.setScroll(s.progress),
  });
  gsap.to('.hero__meta, .hero__scroll', {
    yPercent: -60, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true },
  });

  /* statement: each word is exposed in turn */
  const words = splitWords($('.statement__text'));
  gsap.to(words, {
    opacity: 1, filter: 'blur(0px)', ease: 'none', stagger: .08,
    scrollTrigger: { trigger: '.statement', start: 'top 70%', end: 'bottom 75%', scrub: true },
  });

  /* faces: pinned horizontal strip */
  const track = $('.faces__track');
  const distance = () => track.scrollWidth - window.innerWidth;
  const facesTl = gsap.to(track, {
    x: () => -distance(), ease: 'none',
    scrollTrigger: {
      trigger: '.faces', pin: '.faces__pin', start: 'top top',
      end: () => '+=' + distance(), scrub: 1, invalidateOnRefresh: true,
      refreshPriority: 4, // pins refresh top-to-bottom; see js/sections.js
      onUpdate: s => gsap.set('.faces__progress span', { scaleX: s.progress }),
    },
  });
  $$('.face').forEach((f, i) => {
    // inner parallax against the strip's motion
    gsap.fromTo($$('img', f), { xPercent: -6 }, {
      xPercent: 6, ease: 'none',
      scrollTrigger: { trigger: f, containerAnimation: facesTl, start: 'left right', end: 'right left', scrub: true },
    });
    // develop each portrait from black as it enters
    gsap.fromTo($('.face__img', f), { filter: 'brightness(0) contrast(1.05) grayscale(1)' }, {
      filter: 'brightness(.82) contrast(1.05) grayscale(1)', ease: 'none',
      scrollTrigger: { trigger: f, containerAnimation: facesTl, start: 'left 95%', end: 'left 45%', scrub: true },
    });
    // the cursor is a softbox
    f.addEventListener('pointermove', e => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--lx', ((e.clientX - r.left) / r.width) * 100 + '%');
      f.style.setProperty('--ly', ((e.clientY - r.top) / r.height) * 100 + '%');
    });
  });
  gsap.from('.faces__head > *', {
    y: 60, autoAlpha: 0, stagger: .1, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.faces', start: 'top 60%' },
  });

  $$('.section-head').forEach(h => gsap.from(h.children, {
    y: 60, autoAlpha: 0, stagger: .1, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: h, start: 'top 80%' },
  }));

  /* contact: characters rise, light comes up */
  const chars = splitChars($('.contact__title'));
  gsap.from(chars, {
    yPercent: 110, rotate: 6, autoAlpha: 0, stagger: .025, duration: 1.2, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 60%' },
  });
  gsap.from('.contact__portrait img', {
    autoAlpha: 0, scale: 1.08, filter: 'brightness(0)', duration: 2, ease: 'power3.out',
    scrollTrigger: { trigger: '.contact', start: 'top 65%' },
  });
  gsap.from('.contact__bio, .contact__facts, .contact__portrait figcaption', {
    y: 24, autoAlpha: 0, stagger: .1, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: '.contact', start: 'top 55%' },
  });
  gsap.from('.contact__btn', {
    scale: 0, duration: 1.4, ease: 'elastic.out(1, .5)',
    scrollTrigger: { trigger: '.contact', start: 'top 40%' },
  });
}

/* ---------------- client marquee: speed follows scroll velocity ---------------- */
(function marquee() {
  const rows = $$('.marquee').map(m => ({ el: $('.marquee__inner', m), dir: +m.dataset.dir, x: 0 }));
  let boost = 0;
  lenis?.on('scroll', e => { boost = Math.min(Math.abs(e.velocity) * .6, 30); });
  gsap.ticker.add(() => {
    boost *= .92;
    rows.forEach(r => {
      const half = r.el.scrollWidth / 2;
      if (!half) return;
      r.x -= (reduced ? 0 : .6 + boost) * r.dir;
      r.x = ((r.x % half) - half) % half;
      gsap.set(r.el, { x: r.x });
    });
  });
})();
