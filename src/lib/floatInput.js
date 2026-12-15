// Connects the floating-object physics to the page: the pointer (hover knocks objects away,
// press and drag picks one up and throws it), and the page elements they bounce off.
// Nothing here ever blocks a click on a link or button, or stops text from being selected:
// an object can only be picked up where the press would not have done anything else.
import { pickBody, releaseBody } from "./physics";

const COLLIDE_DESKTOP = "h1, h2, .card, .glass, .btn-primary, .btn-ghost, header a, header button";
const COLLIDE_MOBILE = "h1, h2";
const INTERACTIVE =
  'a, button, input, textarea, select, label, summary, iframe, video, [role="button"], [role="link"], [role="dialog"], [contenteditable=""], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Pressing on a link, a control or on text keeps its usual meaning.
const canGrab = (target) => {
  if (!(target instanceof Element)) return true;
  if (target.closest(INTERACTIVE)) return false;
  for (const n of target.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return false;
  return true;
};

export const attachInput = (world, { mobile = false } = {}) => {
  const html = document.documentElement;
  const ptr = { x: -9999, y: -9999, vx: 0, vy: 0, t: 0, active: false, touch: false };
  let hold = null;
  let docRects = [];
  let lastScroll = window.scrollY;
  let horizonEls = [];
  let horizonAt = -1e9;
  let cursor = "";
  const fixedCache = new WeakMap();
  const range = document.createRange();

  const isFixed = (el) => {
    if (fixedCache.has(el)) return fixedCache.get(el);
    let fixed = false;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (getComputedStyle(n).position === "fixed") {
        fixed = true;
        break;
      }
    }
    fixedCache.set(el, fixed);
    return fixed;
  };

  // Measured in page coordinates now and then, so each frame only subtracts the scroll.
  const measure = () => {
    const sy = window.scrollY;
    const out = [];
    document.querySelectorAll(mobile ? COLLIDE_MOBILE : COLLIDE_DESKTOP).forEach((el) => {
      if (el.closest("[aria-hidden='true'], [role='dialog']")) return;
      let r = el.getBoundingClientRect();
      if (/^H[12]$/.test(el.tagName)) {
        // Headings: the box around the words, not the full-width block.
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        if (t.width > 0) r = t;
      }
      if (r.width < 8 || r.height < 8) return;
      const fixed = isFixed(el);
      out.push({ x: r.left, y: fixed ? r.top : r.top + sy, w: r.width, h: r.height, fixed });
    });
    docRects = out;
  };

  const setCursor = (c) => {
    if (c === cursor) return;
    cursor = c;
    document.body.style.cursor = c;
  };

  const move = (x, y, touch) => {
    const now = performance.now();
    const dt = Math.max(1, now - ptr.t) / 1000;
    if (ptr.active && now - ptr.t < 120) {
      ptr.vx = clamp(ptr.vx * 0.35 + ((x - ptr.x) / dt) * 0.65, -5000, 5000);
      ptr.vy = clamp(ptr.vy * 0.35 + ((y - ptr.y) / dt) * 0.65, -5000, 5000);
    } else {
      ptr.vx = 0;
      ptr.vy = 0;
    }
    ptr.x = x;
    ptr.y = y;
    ptr.t = now;
    ptr.active = true;
    ptr.touch = touch;
    if (hold) {
      hold.x = x;
      hold.y = y;
    }
  };

  const grab = (index, x, y) => {
    hold = { index, x, y };
    setCursor("grabbing");
    html.style.userSelect = "none";
    html.style.webkitUserSelect = "none";
  };

  // Stop the click that follows a drag from reaching whatever is underneath.
  const blockClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const release = () => {
    if (!hold) return;
    const fresh = performance.now() - ptr.t < 80;
    releaseBody(world, hold.index, fresh ? ptr.vx : 0, fresh ? ptr.vy : 0);
    hold = null;
    html.style.userSelect = "";
    html.style.webkitUserSelect = "";
    window.addEventListener("click", blockClick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", blockClick, { capture: true }), 0);
  };

  const onPointerMove = (e) => {
    if (e.pointerType === "touch") return; // touch has its own handlers below
    move(e.clientX, e.clientY, false);
    if (hold) return;
    const over = pickBody(world, e.clientX, e.clientY) >= 0 && canGrab(e.target);
    setCursor(over ? "grab" : "");
  };
  const onPointerOut = (e) => {
    if (!e.relatedTarget && e.pointerType !== "touch") ptr.active = false;
  };
  const onMouseDown = (e) => {
    if (e.button !== 0) return;
    const i = pickBody(world, e.clientX, e.clientY);
    if (i < 0 || !canGrab(e.target)) return;
    e.preventDefault(); // no text selection, no focus change
    move(e.clientX, e.clientY, false);
    grab(i, e.clientX, e.clientY);
  };
  const onMouseUp = () => {
    if (!hold) return;
    release();
    setCursor("grab");
  };

  const onTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    move(t.clientX, t.clientY, true);
    const i = pickBody(world, t.clientX, t.clientY, 8);
    if (i < 0 || !canGrab(e.target)) return;
    e.preventDefault(); // this finger is holding an object, not scrolling the page
    grab(i, t.clientX, t.clientY);
  };
  const onTouchMove = (e) => {
    const t = e.touches[0];
    if (!t) return;
    move(t.clientX, t.clientY, true);
    if (hold && e.cancelable) e.preventDefault();
  };
  const onTouchEnd = () => {
    release();
    setCursor("");
    ptr.active = false;
  };

  const onBlur = () => {
    release();
    ptr.active = false;
  };

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  const timer = setInterval(measure, 1200);
  window.addEventListener("resize", measure);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("touchstart", onTouchStart, { passive: false });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true });
  window.addEventListener("blur", onBlur);

  // Called once per frame: what the physics should see right now.
  const frame = (dt) => {
    const sy = window.scrollY;
    const vScroll = dt > 0 ? clamp((sy - lastScroll) / dt, -6000, 6000) : 0;
    lastScroll = sy;
    const H = window.innerHeight;
    const rects = [];
    for (const r of docRects) {
      const y = r.fixed ? r.y : r.y - sy;
      if (y > H + 200 || y + r.h < -200) continue;
      rects.push({ x: r.x, y, w: r.w, h: r.h, vx: 0, vy: r.fixed ? 0 : -vScroll });
    }
    // The Ask Bu button's event horizon (fixed, so no scroll shift). Looked up
    // now and then, read every frame because it fades in and out.
    const horizons = [];
    const now = performance.now();
    if (now - horizonAt > 500) {
      horizonEls = Array.from(document.querySelectorAll("[data-horizon]"));
      horizonAt = now;
    }
    const pulling = world.bodies.some((b) => b.soft > 0.35);
    for (const el of horizonEls) {
      if (!el.isConnected) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8) continue;
      horizons.push({ x: r.left, y: r.top, w: r.width, h: r.height });
      if (el.classList.contains("is-pulling") !== pulling) el.classList.toggle("is-pulling", pulling);
    }
    if (performance.now() - ptr.t > 90) {
      ptr.vx *= 0.6;
      ptr.vy *= 0.6;
    }
    return {
      rects,
      horizons,
      hold,
      pointer: ptr.active && !hold ? { x: ptr.x, y: ptr.y, vx: ptr.vx, vy: ptr.vy, r: ptr.touch ? 26 : 14 } : null,
    };
  };

  const destroy = () => {
    if (hold) release();
    ro.disconnect();
    clearInterval(timer);
    window.removeEventListener("resize", measure);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
    window.removeEventListener("blur", onBlur);
    setCursor("");
  };

  return { frame, destroy };
};
