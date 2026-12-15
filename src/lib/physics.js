// Tiny 2D physics for the floating background objects.
// Units are CSS pixels with y pointing down, so bodies line up with page elements.
// Bodies are circles. Each one floats back to a "home" spot on a soft spring, bumps into
// the other bodies, the pointer, page elements (cards, headings, nav) and the screen edges.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const TUNING = {
  home: 2.2, // spring back to the home spot (1/s^2)
  drag: 1.4, // air drag (1/s)
  wander: 60, // slow idle drift (px/s^2)
  maxSpeed: 2200, // px/s
  bodyBounce: 0.82,
  rectBounce: 0.6,
  wallBounce: 0.55,
  pointerBounce: 0.6,
  follow: 22, // how tightly a held body follows the pointer
  horizonReach: 120, // px around the Ask Bu button where objects start to soften
  horizonDrag: 7, // extra drag at the button's edge
  horizonPull: 260, // gentle pull toward the button's edge
  ghostDepth: 0.9, // overlap (as a share of the radius) past which a body slips behind a page element
};

export const createWorld = (defs, width, height) => ({
  width,
  height,
  time: 0,
  bodies: defs.map((d, i) => ({
    r: d.r,
    hx: d.hx,
    hy: d.hy,
    seed: d.seed ?? i * 0.37,
    x: d.hx * width,
    y: d.hy * height,
    vx: 0,
    vy: 0,
    m: d.r * d.r,
    angle: 0,
    av: 0,
    ghost: false,
    held: false,
    soft: 0, // 0..1, how close it is to the Ask Bu button's event horizon
  })),
});

export const resizeWorld = (w, width, height) => {
  if (!width || !height || (width === w.width && height === w.height)) return;
  const sx = width / w.width;
  const sy = height / w.height;
  for (const b of w.bodies) {
    b.x *= sx;
    b.y *= sy;
  }
  w.width = width;
  w.height = height;
};

// Index of the body under (x, y), or -1.
export const pickBody = (w, x, y, pad = 4) => {
  let best = -1;
  let bestD = Infinity;
  w.bodies.forEach((b, i) => {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < b.r + pad && d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
};

const capSpeed = (b) => {
  const s = Math.hypot(b.vx, b.vy);
  if (s > TUNING.maxSpeed) {
    b.vx *= TUNING.maxSpeed / s;
    b.vy *= TUNING.maxSpeed / s;
  }
};

const integrate = (w, b, h, hold) => {
  if (b.held && hold) {
    b.vx = (hold.x - b.x) * TUNING.follow;
    b.vy = (hold.y - b.y) * TUNING.follow;
  } else {
    const hx = clamp(b.hx * w.width, b.r, w.width - b.r);
    const hy = clamp(b.hy * w.height, b.r, w.height - b.r);
    const t = w.time * 0.25 + b.seed * 10;
    b.vx += ((hx - b.x) * TUNING.home + Math.sin(t * 0.9 + b.seed * 3) * TUNING.wander) * h;
    b.vy += ((hy - b.y) * TUNING.home + Math.cos(t * 0.7 + b.seed * 5) * TUNING.wander) * h;
    const damp = Math.exp(-TUNING.drag * h);
    b.vx *= damp;
    b.vy *= damp;
  }
  capSpeed(b);
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.angle += b.av * h;
  b.av *= Math.exp(-1.2 * h);
};

const collideBodies = (a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2) || 0.001;
  const nx = d2 ? dx / d : 1;
  const ny = d2 ? dy / d : 0;
  const ia = a.held ? 0 : 1 / a.m;
  const ib = b.held ? 0 : 1 / b.m;
  const sum = ia + ib;
  if (!sum) return;
  const pen = min - d;
  a.x -= nx * pen * (ia / sum);
  a.y -= ny * pen * (ia / sum);
  b.x += nx * pen * (ib / sum);
  b.y += ny * pen * (ib / sum);
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const rv = rvx * nx + rvy * ny;
  if (rv < 0) {
    const j = (-(1 + TUNING.bodyBounce) * rv) / sum;
    a.vx -= j * ia * nx;
    a.vy -= j * ia * ny;
    b.vx += j * ib * nx;
    b.vy += j * ib * ny;
    // A glancing hit sets them spinning.
    const vt = rvx * -ny + rvy * nx;
    if (ia) a.av -= (vt / a.r) * 0.3;
    if (ib) b.av += (vt / b.r) * 0.3;
  }
};

// The pointer is a small moving circle that knocks bodies away when it runs into them.
const collidePointer = (b, p) => {
  const dx = b.x - p.x;
  const dy = b.y - p.y;
  const min = b.r + p.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2);
  const nx = d > 0.001 ? dx / d : 0;
  const ny = d > 0.001 ? dy / d : -1;
  b.x = p.x + nx * min;
  b.y = p.y + ny * min;
  const rvx = b.vx - p.vx;
  const rvy = b.vy - p.vy;
  const rv = rvx * nx + rvy * ny;
  if (rv < 0) {
    b.vx -= (1 + TUNING.pointerBounce) * rv * nx;
    b.vy -= (1 + TUNING.pointerBounce) * rv * ny;
    b.av += ((rvx * -ny + rvy * nx) / b.r) * 0.5;
  }
};

// Page elements are boxes that move with the page as it scrolls (vx/vy).
// Returns true if the body overlaps any of them.
const collideRects = (b, rects) => {
  let overlapping = false;
  for (const r of rects) {
    const cx = clamp(b.x, r.x, r.x + r.w);
    const cy = clamp(b.y, r.y, r.y + r.h);
    const dx = b.x - cx;
    const dy = b.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= b.r * b.r) continue;
    overlapping = true;
    if (b.ghost || b.held) continue;
    let nx;
    let ny;
    let pen;
    if (d2 > 1e-6) {
      const d = Math.sqrt(d2);
      nx = dx / d;
      ny = dy / d;
      pen = b.r - d;
    } else {
      // Centre inside the box: leave by the nearest side.
      const left = b.x - r.x;
      const right = r.x + r.w - b.x;
      const top = b.y - r.y;
      const bottom = r.y + r.h - b.y;
      const m = Math.min(left, right, top, bottom);
      nx = m === left ? -1 : m === right ? 1 : 0;
      ny = nx ? 0 : m === top ? -1 : 1;
      pen = m + b.r;
    }
    if (pen > b.r * TUNING.ghostDepth) {
      // Too deep to push out cleanly (a fast scroll, or it was squeezed): let it slip behind.
      b.ghost = true;
      continue;
    }
    b.x += nx * pen;
    b.y += ny * pen;
    const rvx = b.vx - (r.vx || 0);
    const rvy = b.vy - (r.vy || 0);
    const rv = rvx * nx + rvy * ny;
    if (rv < 0) {
      b.vx -= (1 + TUNING.rectBounce) * rv * nx;
      b.vy -= (1 + TUNING.rectBounce) * rv * ny;
      b.av += ((rvx * -ny + rvy * nx) / b.r) * 0.25;
    }
  }
  return overlapping;
};

const collideWalls = (w, b) => {
  if (b.held) return;
  const e = TUNING.wallBounce;
  if (b.x < b.r) {
    b.x = b.r;
    if (b.vx < 0) b.vx = -b.vx * e;
  } else if (b.x > w.width - b.r) {
    b.x = w.width - b.r;
    if (b.vx > 0) b.vx = -b.vx * e;
  }
  if (b.y < b.r) {
    b.y = b.r;
    if (b.vy < 0) b.vy = -b.vy * e;
  } else if (b.y > w.height - b.r) {
    b.y = w.height - b.r;
    if (b.vy > 0) b.vy = -b.vy * e;
  }
};

// input: { rects: [{x,y,w,h,vx,vy}], pointer: {x,y,vx,vy,r} | null, hold: {index,x,y} | null }
// The Ask Bu button's "event horizon": inside its reach a body slows down, is
// drawn gently toward the edge and is softened (b.soft drives the look). It can't
// enter the button: it settles against the edge with almost no bounce.
const horizon = (b, rects, h) => {
  let soft = 0;
  for (const r of rects) {
    const cx = clamp(b.x, r.x, r.x + r.w);
    const cy = clamp(b.y, r.y, r.y + r.h);
    const dx = b.x - cx;
    const dy = b.y - cy;
    const d = Math.hypot(dx, dy);
    const gap = d - b.r;
    const reach = TUNING.horizonReach;
    if (gap > reach) continue;
    const s = clamp(1 - gap / reach, 0, 1);
    soft = Math.max(soft, s);
    if (b.held) continue;
    const k = Math.exp(-TUNING.horizonDrag * s * h);
    b.vx *= k;
    b.vy *= k;
    b.av *= k;
    if (d > 0.001) {
      const nx = dx / d;
      const ny = dy / d;
      if (gap < 0) {
        // Touching: rest on the edge, keep only a little of the push back.
        b.x = cx + nx * b.r;
        b.y = cy + ny * b.r;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= vn * nx * 1.15;
          b.vy -= vn * ny * 1.15;
        }
      } else {
        b.vx -= nx * TUNING.horizonPull * s * s * h;
        b.vy -= ny * TUNING.horizonPull * s * s * h;
      }
    } else {
      // Centre inside the button: lift it out above.
      b.y = r.y - b.r;
    }
  }
  return soft;
};

export const stepWorld = (w, dt, input = {}) => {
  if (!(dt > 0)) return;
  const { rects = [], pointer = null, hold = null, horizons = [] } = input;
  w.bodies.forEach((b, i) => {
    b.held = !!hold && hold.index === i;
  });
  const n = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / n;
  for (let s = 0; s < n; s++) {
    w.time += h;
    for (const b of w.bodies) integrate(w, b, h, hold);
    for (let i = 0; i < w.bodies.length; i++) {
      for (let j = i + 1; j < w.bodies.length; j++) collideBodies(w.bodies[i], w.bodies[j]);
    }
    for (const b of w.bodies) {
      if (pointer && !b.held) collidePointer(b, pointer);
      const overlapping = collideRects(b, rects);
      if (b.ghost && !overlapping) b.ghost = false;
      b.softTarget = horizons.length ? horizon(b, horizons, h) : 0;
      collideWalls(w, b);
    }
  }
  // Ease the softness in and out so the look never pops.
  for (const b of w.bodies) {
    const t = b.softTarget ?? 0;
    b.soft += (t - b.soft) * (1 - Math.exp(-(t > b.soft ? 6 : 2.5) * dt));
  }
};

// Throw a body that was let go with the pointer's velocity.
export const releaseBody = (w, index, vx, vy) => {
  const b = w.bodies[index];
  if (!b) return;
  b.held = false;
  b.vx = clamp(vx, -TUNING.maxSpeed, TUNING.maxSpeed);
  b.vy = clamp(vy, -TUNING.maxSpeed, TUNING.maxSpeed);
};
