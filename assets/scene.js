import { makeField } from './filaments.js';

const stage = document.querySelector('[data-scene]');
if (stage) {
  // Let the headline and poster paint before preparing the geometry.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function start() {
    if (reduced.matches) {
      reduced.addEventListener('change', start, { once: true });
    } else if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => initialize(stage), { timeout: 650 });
    } else {
      requestAnimationFrame(() => initialize(stage));
    }
  }
  start();
}

function initialize(stage) {
  const canvas = stage.querySelector('canvas');
  const toggle = stage.querySelector('.motion-toggle');
  const context = canvas.getContext('2d');
  if (!context) return; // The poster is already visible.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 740px)');
  const state = { time: 0, x: 0, y: 0, scroll: 0, variant: stage.dataset.scene === 'about' ? -.68 : 0 };
  let draw = mobile.matches ? makeField(144, 160) : makeField();
  let paused = false, visible = false, raf = 0, previous = 0;
  let aimX = 0, aimY = 0, progress = 0, start = 0, distance = 1;
  let interval = 1000 / 30;
  const active = () => visible && !document.hidden && !paused && !reduced.matches;
  function paint() {
    draw(context, canvas.width, state);
    stage.classList.add('is-ready');
  }
  function tick(now) {
    if (!active()) { raf = 0; return; }
    raf = requestAnimationFrame(tick);
    const dt = Math.min(90, now - previous);
    if (dt < interval - 1) return;
    previous = now;
    const ease = 1 - Math.exp(-dt / 135);
    state.x += (aimX - state.x) * ease;
    state.y += (aimY - state.y) * ease;
    state.scroll += (progress - state.scroll) * ease;
    state.time += dt / 1000;
    const before = performance.now();
    paint();
    if (performance.now() - before > 30 && interval < 50) {
      draw = makeField(132, 144);
      interval = 50;
    }
  }
  function sync() {
    if (active() && !raf) {
      previous = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!active()) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    toggle.hidden = reduced.matches;
    toggle.setAttribute('aria-label', document.documentElement.lang === 'ar' ?
      (paused ? 'تشغيل الحركة' : 'إيقاف الحركة مؤقتاً') : (paused ? 'Play animation' : 'Pause animation'));
    toggle.setAttribute('aria-pressed', String(paused));
    const icon = toggle.querySelector('path');
    icon.setAttribute('d', paused ? 'M7 5L15 10L7 15Z' : 'M7 5v10M13 5v10');
    icon.setAttribute('fill', paused ? 'currentColor' : 'none');
  }
  function scrolled() {
    progress = Math.min(1, Math.max(0, (window.scrollY - start) / distance));
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const pixels = Math.min(1440, Math.round(box.width * Math.min(2, devicePixelRatio || 1)));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    start = Math.max(0, box.top + window.scrollY - innerHeight * .48);
    distance = Math.max(1, box.height * .98);
    scrolled();
    paint();
  }
  function resetMotion() {
    if (reduced.matches) {
      Object.assign(state, { time: 0, x: 0, y: 0, scroll: 0 });
      aimX = aimY = 0;
      draw = mobile.matches ? makeField(144, 160) : makeField();
      interval = 1000 / 30;
      paint();
    }
    sync();
  }
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !active()) return;
    const rect = stage.getBoundingClientRect();
    aimX = (event.clientX - rect.left) / rect.width * 2 - 1;
    aimY = (event.clientY - rect.top) / rect.height * 2 - 1;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { aimX = aimY = 0; });
  window.addEventListener('scroll', scrolled, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', resetMotion);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  resize();
  sync();
}
