const $ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement; root.classList.add('js');
/* calm: the device asks for less motion (some phones do this to save battery). Everything still plays, only slower and without the scroll effects. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
let clock = 0, last = 0, lastY = scrollY, push = 0;

/* The head: FRAMES pictures from "looking left" to "looking right". Frames 10 to 14 are a blink: he passes through them but never stops there. It looks at the mouse; without a mouse it looks around by itself. */
const FRAMES = 32, MID = 16, frames = Array.from({ length: FRAMES }, () => null), heads = $('.head').map((c) => ({ c, g: c.getContext('2d'), at: -1, seen: false, box: null }));
const load = (i) => new Promise((ok) => { const im = new Image(); im.onload = () => { frames[i] = im; heads.forEach((h) => { h.at = -1; }); ok(); }; im.onerror = ok; im.src = `assets/me/h${String(i).padStart(2, '0')}.webp`; });
load(MID).then(() => { for (let d = 1; d <= MID; d++) { load(MID - d); if (MID + d < FRAMES) load(MID + d); } });
let mouse = null, look = 0, lift = 0, pos = MID, aim = 0; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY, performance.now()]; }, { passive: true });
function drawHeads(now, dt) {
  const live = heads.find((h) => h.seen); if (!live) return; const b = live.c.getBoundingClientRect(); let tx, ty;
  if (mouse && now - mouse[2] < 4000) { tx = clamp((mouse[0] - b.left - b.width / 2) / (innerWidth * 0.42), -1, 1); ty = clamp((mouse[1] - b.top - b.height * 0.45) / innerHeight, -1, 1); } else { tx = [0, -0.85, 0, 0.85][Math.floor(clock / 2400) % 4]; ty = Math.sin(clock * 0.0006) * 0.25; }
  if (now < aim) { tx = innerWidth > innerHeight ? 0.85 : 0; ty = Math.sin((aim - now) * 0.011) * 1.6; }
  const k = 1 - Math.exp(-dt / 170); look += (tx - look) * k; lift += (ty - lift) * k;
  let goal = tx < 0 ? MID + tx * MID : MID + tx * (FRAMES - 1 - MID); if (goal > 9 && goal < 15) goal = goal < 12 ? 9 : 15;
  pos += clamp((goal - pos) * (1 - Math.exp(-dt / 130)), -0.03 * dt, 0.03 * dt); const want = Math.round(pos), best = frames[want] ? want : MID;
  for (const h of heads) if (h.seen) { if (h.at !== best && frames[best]) { h.at = best; h.g.clearRect(0, 0, 900, 900); h.g.drawImage(frames[best], 0, 0, 900, 900); } h.c.style.transform = `translateY(${(lift * 10 + Math.sin(clock * 0.0012) * 6).toFixed(1)}px) rotate(${(look * 2.4).toFixed(2)}deg)`; }
}

/* Rows slide by themselves and speed up with the scroll, each in its own direction. */
const rows = $('.row').map((el) => ({ el, t: el.firstElementChild, d: +el.dataset.dir, k: +(el.dataset.speed || 1), x: 0, seen: false }));
/* Videos: only the ones on screen play. */
const playing = new Set(), eye = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; playing.add(v); v.play().catch(() => {}); } else { playing.delete(v); v.pause(); } }), { threshold: 0.25 });
$('.tile video').forEach((v) => { v.muted = v.defaultMuted = true; eye.observe(v); });
/* If the browser refused to start them (low power mode), start them at the first touch, click or return to the page. */
const wake = () => { if (!document.hidden && !document.querySelector('#viewer').open) playing.forEach((v) => { if (v.paused) v.play().catch(() => {}); }); };
['touchend', 'click', 'keydown', 'pageshow', 'visibilitychange'].forEach((t) => (t === 'pageshow' ? window : document).addEventListener(t, wake, { passive: true }));
const near = new IntersectionObserver((es) => es.forEach((e) => { const o = rows.find((r) => r.el === e.target) || heads.find((h) => h.c === e.target); if (o) o.seen = e.isIntersecting; }), { rootMargin: '80px' }); rows.forEach((r) => near.observe(r.el)); heads.forEach((h) => near.observe(h.c));

const words = $('.w'), lead = $('.lead')[0], props = $('.prop'), cards = $('.card'), about = $('.about')[0], hero = $('.hero h1')[0];
function onFrame(now) {
  const dt = Math.min(50, now - last), y = scrollY, vh = innerHeight; last = now; clock += dt; push += ((y - lastY) - push) * 0.15; lastY = y; drawHeads(now, dt);
  {
    for (const r of rows) if (r.seen) { const half = r.t.scrollWidth / 2; r.x = (r.x + r.d * (dt * (calm ? 0.028 : 0.045) * r.k + (calm ? 0 : push * 0.55) * r.k)) % half; r.t.style.transform = `translate3d(${-(((r.x % half) + half) % half).toFixed(1)}px,0,0)`; }
    const a = about.getBoundingClientRect(); if (a.top < vh && a.bottom > 0) { const p = clamp((vh / 2 - a.top - a.height / 2) / vh, -1, 1), tall = innerWidth <= Math.max(760, vh), far = calm ? 0 : tall ? 0.25 : 1; props.forEach((e, i) => { const s = [1.1, -0.9, 0.7, -1.2][i]; e.style.transform = `translate3d(${(s * p * 10 * far).toFixed(1)}px, ${(-p * 40 * far + Math.sin(clock * 0.001 + i * 1.7) * 10).toFixed(1)}px, 0) rotate(${(s * p * 7 + Math.sin(clock * 0.0008 + i) * 3).toFixed(2)}deg)`; }); }
    const l = lead.getBoundingClientRect(), n = clamp((vh * 0.86 - l.top) / (l.height + vh * 0.22)) * words.length; words.forEach((w, i) => w.classList.toggle('on', i < n));
    cards.forEach((c, i) => { const next = cards[i + 1]; if (!next) return; const cover = clamp(1 - (next.getBoundingClientRect().top - c.getBoundingClientRect().top - 12) / c.offsetHeight); c.style.transform = `scale(${(1 - cover * (calm ? 0 : 0.012) * (cards.length - 1 - i)).toFixed(4)})`; });
  }
  requestAnimationFrame(onFrame);
}
requestAnimationFrame(onFrame);

/* Numbers count up once, when you reach them. */
{ const count = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; count.unobserve(e.target); const el = e.target, to = +el.dataset.to, dec = to % 1 ? 1 : 0, t0 = performance.now(), f = (t) => { const p = clamp((t - t0) / 1300), v = to * (1 - (1 - p) ** 4); el.textContent = (el.dataset.pre || '') + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.post || ''); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }), { threshold: 0.4 }); $('dd').forEach((d) => count.observe(d)); }

/* Questions: he looks at the answer and nods. */
$('.qs button').forEach((b) => b.addEventListener('click', () => { $('.qs button').forEach((o) => o.setAttribute('aria-pressed', o === b)); $('.answer')[0].textContent = b.dataset.a; aim = performance.now() + 1700; }));

/* Full view with sound. Close it with Back to website, a click beside the video, Escape or the phone's back button. */
const viewer = $('#viewer')[0], show = $('.show')[0], tiles = [...new Map($('.work .tile').map((t) => [t.dataset.k, t])).values()]; let shown = 0, pushed = false;
function view(i) {
  shown = (i + tiles.length) % tiles.length; const t = tiles[shown], el = document.createElement('video');
  el.controls = el.loop = el.playsInline = el.disablePictureInPicture = true; el.setAttribute('controlslist', 'nodownload noremoteplayback'); el.className = t.classList.contains('wide') ? 'wide' : ''; el.poster = `assets/i/${t.dataset.k}.jpg`; el.src = `assets/v/${t.dataset.k}.mp4`;
  show.replaceChildren(el); $('p', viewer)[0].textContent = t.getAttribute('aria-label').replace('Open ', '');
  if (!viewer.open) { viewer.showModal(); try { history.pushState({ video: 1 }, ''); pushed = true; } catch { pushed = false; } } playing.forEach((x) => x.pause()); el.play().catch(() => {});
}
document.addEventListener('click', (e) => { const t = e.target.closest('.tile'); if (t) view(tiles.findIndex((x) => x.dataset.k === t.dataset.k)); });
viewer.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b && +b.dataset.go) view(shown + +b.dataset.go); else if (b || !e.target.closest('video')) viewer.close(); });
viewer.addEventListener('close', () => { show.replaceChildren(); playing.forEach((v) => v.play().catch(() => {})); if (pushed) { pushed = false; history.back(); } });
addEventListener('popstate', () => { if (viewer.open) { pushed = false; viewer.close(); } });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* No saving from the right-click menu or by dragging. */
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.tile, .show, canvas, img')) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (e.target.closest('.tile, .show, img')) e.preventDefault(); });

/* Arrows for a card that holds more than fits. */
$('.slide').forEach((m) => { const a = document.createElement('div'); a.className = 'arrows'; a.innerHTML = '<button type="button" aria-label="Earlier videos">\u2190</button><button type="button" aria-label="More videos">\u2192</button>'; const [l, r] = a.children, set = () => { l.disabled = m.scrollLeft < 4; r.disabled = m.scrollLeft > m.scrollWidth - m.clientWidth - 4; }; l.onclick = () => m.scrollBy({ left: -m.clientWidth * 0.7 }); r.onclick = () => m.scrollBy({ left: m.clientWidth * 0.7 }); m.addEventListener('scroll', set, { passive: true }); addEventListener('resize', set); m.previousElementSibling.append(a); set(); });
