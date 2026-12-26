/* =========================================================
   ACTINIC LIGHT v1 — three photographic set pieces
   · DARKROOM   campaign prints develop under a red safelight,
                then the room lights come on
   · STROBE     a splash in motion; one flash freezes it
   · VIEWFINDER dawn seen through the camera, ending in a capture
   Relies on globals from main.js: $, $$, lenis, reduced,
   finePointer, CAMPAIGNS.
   Pinned sections take refreshPriority by page order (higher =
   earlier on the page) so their spacing is measured top-down.
   ========================================================= */

/* ================= DARKROOM ================= */
(function darkroom() {
  const wrap = $('.darkroom__prints'), defs = $('#devFilters');
  const status = $('.js-dr-status');

  const prints = CAMPAIGNS.map((c, i) => {
    // per-print liquid distortion: noise displaces the image like developer sloshing in a tray
    defs.insertAdjacentHTML('beforeend', `
      <filter id="dev${i}" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="2" seed="${i * 7 + 3}" />
        <feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G" />
      </filter>`);
    const tilt = (i % 2 ? 1 : -1) * (1.2 + (i % 3) * .8);
    wrap.insertAdjacentHTML('beforeend', `
      <figure class="print" style="--tilt:${tilt}deg">
        <span class="print__peg"></span>
        <div class="print__paper">
          <div class="print__img"><img src="${c.src}" alt="${c.title} — ${c.tag.toLowerCase()} photograph by Chandra Prakash S" style="object-position:${c.pos}" /></div>
          <span class="print__bar" aria-hidden="true"><i></i></span>
          <figcaption class="print__cap mono"><span>${String(i + 1).padStart(2, '0')} · ${c.title}</span><span class="print__tag" data-tag="${c.tag}">${c.tag}</span></figcaption>
        </div>
      </figure>`);
    const el = wrap.lastElementChild;
    return {
      i, el, d: 0,
      img: $('img', el), paper: $('.print__paper', el), bar: $('.print__bar i', el), tag: $('.print__tag', el), done: false,
      disp: $(`#dev${i} feDisplacementMap`), turb: $(`#dev${i} feTurbulence`),
      swing: gsap.quickTo(el, 'rotation', { duration: 1.4 + i * .15, ease: 'elastic.out(1, .25)' }),
    };
  });

  // d: 0 = blank paper, 1 = fully developed
  // Made to read clearly under the red light: blank white paper, then the shadows come up
  // first and the whole picture builds to full contrast. Each print also shows its own
  // progress (a bar and a percentage), a wet sheen while it is in the developer, and a
  // small settle when it is done.
  const paint = p => {
    const d = Math.pow(p.d, .7);
    p.img.style.filter = d > .995 ? 'none'
      : `url(#dev${p.i}) brightness(${(1 + 3.2 * Math.pow(1 - d, 1.6)).toFixed(3)}) contrast(${(.12 + .88 * d).toFixed(3)}) saturate(${d.toFixed(3)})`;
    p.disp.setAttribute('scale', (60 * (1 - d) * (1 - d)).toFixed(2));
    p.bar.style.transform = `scaleX(${p.d.toFixed(3)})`;
    p.el.style.setProperty('--wet', p.d > 0 && p.d < 1 ? (1 - p.d * .8).toFixed(3) : 0);
    const done = p.d > .995;
    p.tag.textContent = done || p.d <= 0 ? p.tag.dataset.tag : `${Math.round(p.d * 100)}%`;
    p.el.classList.toggle('is-done', done);
    if (done && !p.done) gsap.fromTo(p.paper, { scale: 1.04 }, { scale: 1, duration: .6, ease: 'back.out(3)', overwrite: 'auto' });
    p.done = done;
  };
  prints.forEach(paint);

  const safelight = $('.darkroom__safelight');
  const updateStatus = () => {
    const pct = Math.round(prints.reduce((a, p) => a + p.d, 0) / prints.length * 100);
    const lit = parseFloat(getComputedStyle(safelight).opacity) < .5;
    status.textContent = lit ? `Lights on · ${prints.length} prints` : pct ? `Developing · ${pct}%` : 'Safelight on';
  };

  if (reduced) {
    prints.forEach(p => { p.d = 1; paint(p); });
    gsap.set(safelight, { opacity: 0 });
    updateStatus();
    return;
  }

  // developer sloshes while a print is in the tray
  gsap.ticker.add(t => prints.forEach(p => {
    if (p.d <= 0 || p.d >= 1) return;
    p.turb.setAttribute('baseFrequency', `${(.008 + Math.sin(t * 1.3 + p.i) * .002).toFixed(4)} ${(.014 + Math.cos(t + p.i) * .003).toFixed(4)}`);
  }));

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.darkroom', pin: '.darkroom__pin', start: 'top top', end: '+=190%', scrub: .6,
      refreshPriority: 3,
    },
    onUpdate: updateStatus,
  });
  // All four prints go into the tray together and develop with a short overlap, so
  // something is visibly happening from the first scroll, with no dead stretch.
  // The title and the prints arrive while the section is still sliding in, so it never
  // shows up as an empty red room; developing starts the moment it pins.
  gsap.timeline({ scrollTrigger: { trigger: '.darkroom', start: 'top 85%', end: 'top 10%', scrub: .6 } })
    .from('.darkroom__head > *', { y: 60, autoAlpha: 0, stagger: .08, duration: .5, ease: 'power2.out' }, 0)
    .from('.print', { yPercent: -25, autoAlpha: 0, stagger: .08, duration: .6, ease: 'power2.out' }, .2);
  prints.forEach((p, i) => tl.to(p, { d: 1, duration: 1, ease: 'none', onUpdate: () => paint(p) }, .05 + i * .25));
  tl.to(safelight, { opacity: 0, duration: .35, ease: 'power2.inOut' }, '-=.15')
    .to({}, { duration: .15 });

  // prints swing on their pegs with scroll speed, and when the cursor brushes them
  let v = 0;
  lenis?.on('scroll', e => { v = e.velocity; });
  gsap.ticker.add(() => {
    v *= .9;
    prints.forEach((p, i) => p.swing(gsap.utils.clamp(-9, 9, v * .35 * (i % 2 ? 1 : -.8))));
  });
  prints.forEach(p => p.el.addEventListener('pointerenter', e => {
    const r = p.el.getBoundingClientRect();
    const dir = e.clientX < r.left + r.width / 2 ? 1 : -1;
    gsap.fromTo(p.paper, { rotation: 7 * dir }, { rotation: 0, duration: 2, ease: 'elastic.out(1, .2)', overwrite: true });
  }));
})();

/* ================= STROBE ================= */
(function strobe() {
  const cvs = $('.strobe__canvas'), ctx = cvs.getContext('2d');
  const shutterEl = $('.js-shutter'), stateEl = $('.js-strobe-state'), capEl = $('.js-strobe-cap');
  const led = $('.strobe__led');
  const img = new Image();
  img.src = 'img/splash-02.jpg';   // from the Splash series

  let W = 0, H = 0, dpr = 1, rect = null;
  let p = reduced ? 1 : 0, frozen = reduced, visible = false, time = 0, last = 0;

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = cvs.clientWidth; H = cvs.clientHeight;
    cvs.width = W * dpr; cvs.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ar = img.naturalWidth / img.naturalHeight;
    const h = Math.min(H * .84, (W > 760 ? W * .42 : W * .86) / ar), w = h * ar;
    const cx = W > 760 ? W * .64 : W / 2;
    rect = { x: cx - w / 2, y: (H - h) / 2, w, h };
  }

  // the photograph's edges fade into the black stage
  function feather() {
    const f = rect.w * .12, { x, y, w, h } = rect;
    const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    };
    edge(x - 40, 0, x + f, 0, x - 60, y - 60, f + 60, h + 120);
    edge(x + w + 40, 0, x + w - f, 0, x + w - f, y - 60, f + 60, h + 120);
    edge(0, y - 40, 0, y + f, x - 60, y - 60, w + 120, f + 60);
    edge(0, y + h + 40, 0, y + h - f, x - 60, y + h - f, w + 120, f + 60);
  }

  function draw(t) {
    requestAnimationFrame(draw);
    const dt = Math.min(50, t - (last || t)); last = t;
    if (!visible || !rect) return;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);

    if (frozen) { ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h); feather(); return; }

    // A slow shutter: the frame is the average of many instants of moving water.
    // Each pass is drawn at 1/(k+1) opacity, which keeps a running mean of all passes.
    time += dt * .001;
    const m = 1 - gsap.parseEase('power2.inOut')(Math.min(1, p / .9)) * .86;   // how much it moves
    const N = 12, cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    for (let k = 0; k < N; k++) {
      const ph = time * 2.1 + k * .2;
      const dx = (Math.sin(ph * 1.3) * 34 + Math.sin(ph * 3.7) * 9) * m;
      const dy = (Math.cos(ph * 1.1) * 22 - k * 3.2) * m;
      const s = 1 + Math.sin(ph * .9) * .05 * m;
      ctx.save();
      ctx.globalAlpha = 1 / (k + 1);
      ctx.translate(cx + dx, cy + dy);
      ctx.rotate(Math.sin(ph * .7) * .03 * m);
      ctx.scale(s, s);
      ctx.drawImage(img, -rect.w / 2, -rect.h / 2, rect.w, rect.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    feather();
  }

  const speeds = [30, 60, 125, 250, 500, 1000, 2000, 4000];
  function setState(progress) {
    p = progress;
    const nowFrozen = p >= .9;
    if (nowFrozen && !frozen) {
      frozen = true;
      gsap.fromTo('.strobe__flash', { opacity: .95 }, { opacity: 0, duration: .9, ease: 'power2.out' });
      gsap.fromTo('.strobe__shutter', { scale: 1.06 }, { scale: 1, duration: .6, ease: 'expo.out' });
    } else if (!nowFrozen && frozen) frozen = false;
    shutterEl.textContent = frozen ? 8000 : speeds[Math.min(speeds.length - 1, Math.floor(p / .9 * speeds.length))];
    const ready = p > .6;
    led.className = 'strobe__led' + (frozen ? ' is-fired' : ready ? ' is-ready' : '');
    stateEl.textContent = frozen ? 'Fired · 1/8000 s' : ready ? 'Strobe ready' : 'Strobe charging';
    capEl.textContent = frozen
      ? 'One strobe pop, a few microseconds long, freezes every drop.'
      : 'At slow shutter speeds the water is a blur. Scroll to fire the strobe.';
  }

  const start = () => { layout(); requestAnimationFrame(draw); setState(p); };
  img.complete ? start() : img.addEventListener('load', start);
  addEventListener('resize', () => img.complete && layout());
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(cvs);

  if (!reduced) ScrollTrigger.create({
    trigger: '.strobe', pin: '.strobe__pin', start: 'top top', end: '+=170%', scrub: true,
    refreshPriority: 2,
    onUpdate: s => setState(s.progress),
  });
})();

/* ================= VIEWFINDER =================
   Dawn through the camera. The real frame starts deep blue and
   underexposed; as you scroll the light arrives, auto-exposure
   follows it, and the histogram is measured from the photograph
   itself at each exposure. Autofocus locks on the boat, the
   shutter fires, and the frame becomes a print. */
(function viewfinder() {
  const els = {
    photo: $('.vf__photo'), night: $('.vf__night'),
    shutter: $('.js-vf-shutter'), f: $('.js-vf-f'), iso: $('.js-vf-iso'), shots: $('.js-vf-shots'),
    needle: $('.vf__needle'), focus: $('.vf__focus'), pin: $('.sunrise__pin'), histo: $('.vf__histo'),
  };
  const SUBJECT = { x: .46, y: .62 };            // the boat and its crew, in image coordinates
  const pick = (list, t) => list[Math.min(list.length - 1, Math.floor(t * list.length))];
  const hx = els.histo.getContext('2d');
  const BINS = 60;
  let lum = null;                                 // sampled luminance of the photograph, 0..1
  const state = { t: 0, zoom: 1.16 };

  // sample the photograph once (same-origin file, so the canvas stays readable)
  const sampler = new Image();
  sampler.src = 'img/sm/fishermen-01.jpg';
  sampler.onload = () => {
    const c = document.createElement('canvas'); c.width = 120; c.height = 80;
    const x = c.getContext('2d'); x.drawImage(sampler, 0, 0, 120, 80);
    const d = x.getImageData(0, 0, 120, 80).data;
    lum = new Float32Array(d.length / 4);
    for (let i = 0; i < lum.length; i++) lum[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
    drawHisto(state.t);
  };

  // how bright the scene renders at t: the photo's brightness filter times the blue night layer
  const gain = t => (.22 + .78 * t) * (1 - .75 * (1 - t) * (1 - t));

  function drawHisto(t) {
    const w = els.histo.width, h = els.histo.height;
    hx.clearRect(0, 0, w, h);
    if (!lum) return;
    const bins = new Float32Array(BINS), g = gain(t);
    for (let i = 0; i < lum.length; i++) bins[Math.min(BINS - 1, Math.floor(Math.min(1, lum[i] * g) * BINS))]++;
    const peak = Math.max(...bins);
    hx.fillStyle = 'rgba(236,230,218,.75)';
    for (let b = 0; b < BINS; b++) {
      const bh = Math.sqrt(bins[b] / peak) * h;   // square root, as camera histograms compress peaks
      hx.fillRect(b * (w / BINS), h - bh, w / BINS - 1, bh);
    }
  }

  function expose(t) {
    state.t = t;
    els.photo.style.filter = `brightness(${(.22 + .78 * t).toFixed(3)}) saturate(${(.35 + .65 * t).toFixed(3)})`;
    els.night.style.opacity = ((1 - t) * (1 - t)).toFixed(3);
    // auto-exposure follows the light
    els.shutter.textContent = pick([15, 30, 60, 125, 250, 500], t);
    els.f.textContent = pick(['2.8', '4', '5.6', '8'], t);
    els.iso.textContent = pick([3200, 1600, 800, 400, 200, 100], t);
    drawHisto(t);
  }

  // where the subject sits on screen, given object-fit: cover and the current zoom
  function trackFocus() {
    const W = els.pin.clientWidth, H = els.pin.clientHeight;
    const iw = els.photo.naturalWidth || 3, ih = els.photo.naturalHeight || 2;
    const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
    let x = (W - dw) / 2 + SUBJECT.x * dw, y = (H - dh) / 2 + SUBJECT.y * dh;
    const ox = W * SUBJECT.x, oy = H * SUBJECT.y;           // the zoom is centred on the subject
    x = ox + (x - ox) * state.zoom; y = oy + (y - oy) * state.zoom;
    gsap.set(els.focus, { x, y });
    els.focus.classList.toggle('is-locked', state.t > .45);
  }

  if (reduced) { expose(1); state.zoom = 1; return; }

  let captured = false;
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.sunrise', pin: '.sunrise__pin', start: 'top top', end: '+=240%', scrub: 1,
      refreshPriority: 1,
      onUpdate: s => {
        // the shutter fires once, as the capture starts
        const now = s.progress > .84;
        if (now && !captured) {
          captured = true;
          els.shots.textContent = '35';
          gsap.fromTo('.vf__blink', { opacity: 1 }, { opacity: 0, duration: .25, ease: 'power1.in', delay: .06 });
        } else if (!now && captured) {
          captured = false;
          els.shots.textContent = '36';
        }
      },
    },
  });
  const light = { t: 0 };
  tl.to(light, { t: 1, duration: .8, ease: 'none', onUpdate: () => { expose(light.t); trackFocus(); } }, 0)
    // the photographer eases the zoom out to frame the whole launch
    .fromTo(state, { zoom: 1.16 }, { zoom: 1, duration: .8, ease: 'power1.inOut', onUpdate: () => {
      gsap.set(els.photo, { scale: state.zoom, transformOrigin: `${SUBJECT.x * 100}% ${SUBJECT.y * 100}%` });
    } }, 0)
    // the title gives way to the camera
    .to('.sunrise__copy', { autoAlpha: 0, y: -40, duration: .12 }, .16)
    .fromTo('.vf', { autoAlpha: 0 }, { autoAlpha: 1, duration: .1 }, .14)
    // capture: the frame becomes a print
    .to('.vf', { autoAlpha: 0, duration: .05 }, .85)
    .to('.vf__frame', {
      scale: .6, rotation: -2.5, borderRadius: 2,
      boxShadow: '0 0 0 14px #ece6da, 0 0 0 15px rgba(0,0,0,.2), 0 50px 90px rgba(0,0,0,.7)',
      duration: .13, ease: 'power3.out',
    }, .86)
    .fromTo('.sunrise__caption', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .08 }, .93)
    .to({}, { duration: .06 });

  // the title is already up as the section slides in, instead of a black screen
  gsap.from('.sunrise__copy > *', { y: 60, autoAlpha: 0, stagger: .06, ease: 'power2.out',
    scrollTrigger: { trigger: '.sunrise', start: 'top 80%', end: 'top 15%', scrub: .6 } });

  expose(0);
  gsap.set(els.photo, { scale: state.zoom, transformOrigin: `${SUBJECT.x * 100}% ${SUBJECT.y * 100}%` });
  const ready = () => trackFocus();
  els.photo.complete ? ready() : els.photo.addEventListener('load', ready);
  addEventListener('resize', trackFocus);
  // the exposure meter never sits perfectly still
  gsap.ticker.add(t => gsap.set(els.needle, { xPercent: Math.sin(t * 1.7) * 60 + Math.sin(t * 4.3) * 25 }));
})();

/* Section changes: each section rises over the last one (handoff, js/guards.js). */
handoff(['.hero', '.statement', '.faces', '.darkroom', '.strobe', '.sunrise', '.clients', '.contact'].map(s => document.querySelector(s)));

