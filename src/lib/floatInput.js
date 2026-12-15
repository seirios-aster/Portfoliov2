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
  let horizonRects = [];
  let pulling = null;
  let measureQueued = 0;
  let lookedAt = 0;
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

  // Measured in page coordinates only when the layout changes (resize, content
  // growing), never every frame, so each frame only subtracts the scroll and the
  // browser never has to stop and lay out the page mid-animation.
  const measure = () => {
    measureQueued = 0;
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
    // The Ask Bu button is fixed in the corner, so its box only changes with the layout.
    horizonRects = [];
    document.querySelectorAll("[data-horizon]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width >= 8) horizonRects.push({ el, x: r.left, y: r.top, w: r.width, h: r.height });
    });
  };
  // Batch bursts of layout changes into one measurement on an idle moment.
  const queueMeasure = () => {
    if (measureQueued) return;
    measureQueued = (window.requestIdleCallback || ((f) => setTimeout(f, 120)))(measure, { timeout: 500 });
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

  const onTouchEnd = () => {
    release();
    setCursor("");
    ptr.active = false;
  };

  const onBlur = () => {
    release();
    ptr.active = false;
  };

  // On touch screens a finger only nudges objects; it never picks one up. Grabbing
  // needed a touch listener that could cancel scrolling, and that made the phone
  // wait on the page before every scroll, which felt laggy. These listeners are
  // passive, so scrolling never waits.
  const touchOnly = mobile || window.matchMedia("(hover: none)").matches;
  const onTouchNudge = (e) => {
    const t = e.touches[0];
    if (t) move(t.clientX, t.clientY, true);
  };

  measure();
  // Headings and cards slide into place as they appear; measure again once they've settled.
  const settle = [setTimeout(queueMeasure, 1500), setTimeout(queueMeasure, 4000)];
  const ro = new ResizeObserver(queueMeasure);
  ro.observe(document.body);
  if (document.fonts?.ready) document.fonts.ready.then(queueMeasure);
  window.addEventListener("resize", queueMeasure);
  window.addEventListener("pointerout", onPointerOut, { passive: true });
  window.addEventListener("blur", onBlur);
  if (touchOnly) {
    window.addEventListener("touchstart", onTouchNudge, { passive: true });
    window.addEventListener("touchmove", onTouchNudge, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
  } else {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
  }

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
    // The Ask Bu button's event horizon (fixed, so no scroll shift), from the cached box.
    const horizons = [];
    const pull = world.bodies.some((b) => b.soft > 0.35);
    // The button is gone while the chat is open; look for it again now and then.
    if (!horizonRects.length && performance.now() - lookedAt > 1000) {
      lookedAt = performance.now();
      queueMeasure();
    }
    for (const h of horizonRects) {
      if (!h.el.isConnected) {
        queueMeasure();
        continue;
      }
      horizons.push(h);
      if (pull !== pulling) h.el.classList.toggle("is-pulling", pull);
    }
    pulling = pull;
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
    settle.forEach(clearTimeout);
    if (measureQueued) (window.cancelIdleCallback || clearTimeout)(measureQueued);
    window.removeEventListener("resize", queueMeasure);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("touchstart", onTouchNudge);
    window.removeEventListener("touchmove", onTouchNudge);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
    window.removeEventListener("blur", onBlur);
    setCursor("");
  };

  return { frame, destroy };
};
